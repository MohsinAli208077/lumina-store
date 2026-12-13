import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { getCookie, setCookie, deleteCookie } from "@tanstack/react-start/server";
import { currentSource, getSql, withTransaction, type Sql } from "@/lib/db";
import { digest, money } from "@/lib/format";
import { couponOff, deliveryFee, priceOf, type Snapshot } from "@/lib/store";
import {
  cleanBuyer,
  cleanReturn,
  cleanReview,
  cleanTicket,
  passwordIssue,
  publicCoupons,
  publicSettings,
} from "@/lib/catalog-guard";
import {
  defaultCategories,
  defaultCoupons,
  defaultHero,
  defaultNotes,
  defaultProducts,
  defaultReviews,
  defaultSettings,
} from "@/lib/seed";
import type { Order, ReturnReq, Review, Settings, Ticket } from "@/lib/types";

const COOKIE = "lumina_desk";

function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

function checkPassword(password: string, stored: string) {
  if (!stored.startsWith("scrypt:")) return digest(password) === stored;
  const [, salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const next = scryptSync(password, salt, 32);
  const prev = Buffer.from(hash, "hex");
  if (next.length !== prev.length) return false;
  return timingSafeEqual(next, prev);
}

const DUMMY_PASSWORD_HASH = hashPassword("lumina-not-a-real-password");

function asJson<T>(value: unknown): T {
  if (typeof value === "string") return JSON.parse(value) as T;
  return value as T;
}

function blankSnapshot(): Snapshot {
  return {
    settings: defaultSettings(),
    categories: defaultCategories(),
    products: defaultProducts(),
    orders: [],
    customers: [],
    coupons: defaultCoupons(),
    reviews: defaultReviews(),
    tickets: [],
    returns: [],
    notes: defaultNotes(),
    hero: defaultHero(),
    drafts: [],
  };
}

function envValue(name: string) {
  const raw = process.env[name];
  if (!raw) return "";
  return raw.trim().replace(/^['"]+|['"]+$/g, "");
}

function secret() {
  const explicit = envValue("AUTH_SECRET");
  if (explicit) return explicit;
  const password = envValue("ADMIN_PASSWORD");
  if (!password) return "";
  return createHash("sha256").update(`lumina-desk-v1:${password}`).digest("hex");
}

function sign(exp: number) {
  const key = secret();
  const body = String(exp);
  const mac = createHmac("sha256", key).update(body).digest("hex");
  return `${body}.${mac}`;
}

export function durableDb() {
  return currentSource() === "neon" || !process.env["VERCEL"];
}

export function deskConfigured() {
  return Boolean(envValue("ADMIN_EMAIL") && envValue("ADMIN_PASSWORD"));
}

export function deskOpen() {
  const key = secret();
  const raw = getCookie(COOKIE);
  if (!key || !raw) return false;
  const [exp, mac] = raw.split(".");
  if (!exp || !mac) return false;
  if (Number(exp) < Date.now()) return false;
  const expect = createHmac("sha256", key).update(exp).digest("hex");
  const a = Buffer.from(mac);
  const b = Buffer.from(expect);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function safeStringEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) {
    timingSafeEqual(left, left);
    return false;
  }
  return timingSafeEqual(left, right);
}

export async function loginDesk(email: string, password: string) {
  const envEmail = envValue("ADMIN_EMAIL").toLowerCase();
  const envPassword = envValue("ADMIN_PASSWORD");
  if (!envEmail || !envPassword) {
    return { ok: false as const, message: "Add ADMIN_EMAIL and ADMIN_PASSWORD on Vercel, then redeploy." };
  }
  let sql: Sql | null = null;
  try {
    sql = await getSql();
    await ensureGuardTables(sql);
    if (await locked(sql, "desk")) return { ok: false as const, message: "Too many attempts. Try again in a few minutes." };
  } catch {
    sql = null;
  }
  const emailOk = safeStringEqual(email.trim().toLowerCase(), envEmail);
  const passwordOk = safeStringEqual(password, envPassword);
  if (!emailOk || !passwordOk) {
    if (sql) await noteFail(sql, "desk");
    return { ok: false as const, message: "Email or password is incorrect." };
  }
  if (sql) await clearFails(sql, "desk");
  if (process.env["VERCEL"] && currentSource() !== "neon") {
    return { ok: false as const, message: "Neon is not connected on this Vercel project. Add DATABASE_URL, then redeploy." };
  }
  try {
    const sql = await getSql();
    await ensureSeed(sql);
  } catch {
    return { ok: false as const, message: "That email and password matched, but Neon did not connect. Check DATABASE_URL, then redeploy." };
  }
  const exp = Date.now() + 1000 * 60 * 60 * 12;
  setCookie(COOKIE, sign(exp), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return { ok: true as const, message: "" };
}

const CUSTOMER = "lumina_customer";

function signCustomer(exp: number, email: string) {
  const key = secret();
  const body = `${exp}.${email}`;
  const mac = createHmac("sha256", key).update(body).digest("hex");
  return `${body}.${mac}`;
}

function readCustomerEmail() {
  const key = secret();
  const raw = getCookie(CUSTOMER);
  if (!key || !raw) return "";
  const mac = raw.slice(raw.lastIndexOf(".") + 1);
  const rest = raw.slice(0, raw.lastIndexOf("."));
  const dot = rest.indexOf(".");
  if (dot < 1 || !mac) return "";
  const exp = rest.slice(0, dot);
  const email = rest.slice(dot + 1);
  if (Number(exp) < Date.now()) return "";
  const expect = createHmac("sha256", key).update(`${exp}.${email}`).digest("hex");
  const a = Buffer.from(mac);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return "";
  return email;
}

function setCustomerCookie(email: string) {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 30;
  setCookie(CUSTOMER, signCustomer(exp, email), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function logoutDesk() {
  deleteCookie(COOKIE, { path: "/" });
}

export function logoutCustomerSession() {
  deleteCookie(CUSTOMER, { path: "/" });
}

async function ensureGuardTables(sql: Sql) {
  await sql.query(
    `create table if not exists lumina_resets (
      email text primary key,
      code_hash text not null,
      expires_at timestamptz not null,
      attempts integer not null default 0,
      sent_at timestamptz not null default now()
    )`,
  );
  await sql.query(
    `create table if not exists lumina_login_attempts (
      bucket text primary key,
      fails integer not null default 0,
      locked_until timestamptz
    )`,
  );
}

async function locked(sql: Sql, bucket: string) {
  const rows = await sql.query<{ locked_until: string | null }>("select locked_until from lumina_login_attempts where bucket = $1", [bucket]);
  const until = rows[0]?.locked_until;
  return Boolean(until && new Date(until).getTime() > Date.now());
}

async function noteFail(sql: Sql, bucket: string) {
  const rows = await sql.query<{ fails: number }>(
    `insert into lumina_login_attempts (bucket, fails) values ($1, 1)
     on conflict (bucket) do update set fails = lumina_login_attempts.fails + 1
     returning fails`,
    [bucket],
  );
  const fails = Number(rows[0]?.fails || 1);
  if (fails >= 8) {
    await sql.query(
      "update lumina_login_attempts set locked_until = now() + interval '15 minutes', fails = 0 where bucket = $1",
      [bucket],
    );
  }
}

async function clearFails(sql: Sql, bucket: string) {
  await sql.query("delete from lumina_login_attempts where bucket = $1", [bucket]);
}

async function rowsOf<T>(sql: Sql, text: string): Promise<T[]> {
  const rows = await sql.query<{ data: unknown }>(text);
  return rows.map((r) => asJson<T>(r.data));
}

export async function readSnapshot(sql?: Sql): Promise<Snapshot> {
  const db = sql || (await getSql());
  await ensureSeed(db);
  const settingsRows = await db<{ value: unknown }>`select value from lumina_settings where key = 'settings'`;
  const settings = settingsRows[0] ? asJson<Settings>(settingsRows[0].value) : defaultSettings();
  const [categories, products, orders, customers, coupons, reviews, tickets, returns, notes, hero, drafts] = await Promise.all([
    rowsOf<Snapshot["categories"][number]>(db, "select data from lumina_categories order by sort_order, slug"),
    rowsOf<Snapshot["products"][number]>(db, "select data from lumina_products order by sort_order, id"),
    rowsOf<Snapshot["orders"][number]>(db, "select data from lumina_orders order by placed_at desc"),
    rowsOf<Snapshot["customers"][number]>(db, "select data from lumina_customers order by email"),
    rowsOf<Snapshot["coupons"][number]>(db, "select data from lumina_coupons order by code"),
    rowsOf<Snapshot["reviews"][number]>(db, "select data from lumina_reviews order by id desc"),
    rowsOf<Snapshot["tickets"][number]>(db, "select data from lumina_tickets order by id desc"),
    rowsOf<Snapshot["returns"][number]>(db, "select data from lumina_returns order by id desc"),
    rowsOf<Snapshot["notes"][number]>(db, "select data from lumina_notes order by id desc"),
    rowsOf<Snapshot["hero"][number]>(db, "select data from lumina_hero order by sort_order, id"),
    rowsOf<Snapshot["drafts"][number]>(db, "select data from lumina_drafts order by id desc"),
  ]);
  return { settings, categories, products, orders, customers, coupons, reviews, tickets, returns, notes, hero, drafts };
}

export async function readPublic() {
  const snap = await readSnapshot();
  return {
    source: currentSource(),
    durable: durableDb(),
    configured: deskConfigured() || currentSource() === "pglite",
    settings: publicSettings(snap.settings),
    categories: snap.categories,
    products: snap.products,
    coupons: publicCoupons(snap.coupons, snap.settings),
    reviews: snap.reviews.filter((r) => r.approved),
    notes: snap.notes,
    hero: snap.hero,
  };
}

export async function readAdmin() {
  if (!deskOpen()) return { ok: false as const, message: "Sign in again." };
  const snap = await readSnapshot();
  return {
    ok: true as const,
    source: currentSource(),
    configured: deskConfigured(),
    snapshot: {
      ...snap,
      settings: { ...snap.settings, adminPasswordHash: "" },
      customers: snap.customers.map((c) => ({ ...c, passwordHash: "" })),
    },
  };
}

async function ensureSeed(sql: Sql) {
  const n = await sql<{ n: number }>`select count(*)::int as n from lumina_products`;
  if ((n[0]?.n || 0) > 0) return;
  const seed = blankSnapshot();
  await writeSnapshot(sql, seed, true);
}

async function writeSnapshot(sql: Sql, snap: Snapshot, replaceOrders: boolean) {
  await sql.query("insert into lumina_settings (key, value) values ('settings', $1::jsonb) on conflict (key) do update set value = excluded.value, updated_at = now()", [JSON.stringify(snap.settings)]);
  await sql.query("delete from lumina_categories");
  for (let i = 0; i < snap.categories.length; i++) {
    const c = snap.categories[i];
    await sql.query(
      "insert into lumina_categories (slug, name, sort_order, data) values ($1, $2, $3, $4::jsonb)",
      [c.slug, c.name, i, JSON.stringify(c)],
    );
  }
  await sql.query("delete from lumina_products");
  for (let i = 0; i < snap.products.length; i++) {
    const p = snap.products[i];
    await sql.query(
      "insert into lumina_products (id, title, category, price, stock, is_visible, sort_order, data) values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb)",
      [p.id, p.title, p.category, Math.round(p.price), Math.max(0, Math.round(p.stock)), p.visible, i, JSON.stringify(p)],
    );
  }
  await sql.query("delete from lumina_coupons");
  for (const c of snap.coupons) {
    await sql.query("insert into lumina_coupons (code, times_used, data) values ($1, $2, $3::jsonb)", [c.code, c.timesUsed, JSON.stringify(c)]);
  }
  await sql.query("delete from lumina_customers");
  for (const c of snap.customers) {
    await sql.query("insert into lumina_customers (email, data) values ($1, $2::jsonb)", [c.email.toLowerCase(), JSON.stringify(c)]);
  }
  await sql.query("delete from lumina_reviews");
  for (const r of snap.reviews) {
    await sql.query("insert into lumina_reviews (id, product_id, data) values ($1, $2, $3::jsonb)", [r.id, r.productId, JSON.stringify(r)]);
  }
  await sql.query("delete from lumina_tickets");
  for (const t of snap.tickets) await sql.query("insert into lumina_tickets (id, data) values ($1, $2::jsonb)", [t.id, JSON.stringify(t)]);
  await sql.query("delete from lumina_returns");
  for (const r of snap.returns) await sql.query("insert into lumina_returns (id, data) values ($1, $2::jsonb)", [r.id, JSON.stringify(r)]);
  await sql.query("delete from lumina_notes");
  for (const n of snap.notes) await sql.query("insert into lumina_notes (id, data) values ($1, $2::jsonb)", [n.id, JSON.stringify(n)]);
  await sql.query("delete from lumina_hero");
  for (let i = 0; i < snap.hero.length; i++) {
    const h = snap.hero[i];
    await sql.query("insert into lumina_hero (id, sort_order, data) values ($1, $2, $3::jsonb)", [h.id, i, JSON.stringify(h)]);
  }
  await sql.query("delete from lumina_drafts");
  for (const d of snap.drafts) await sql.query("insert into lumina_drafts (id, data) values ($1, $2::jsonb)", [d.id, JSON.stringify(d)]);
  if (replaceOrders) {
    await sql.query("delete from lumina_orders");
    for (const o of snap.orders) await insertOrder(sql, o);
  }
}

export async function saveAdmin(snap: Snapshot) {
  if (!deskOpen()) return { ok: false as const, message: "Sign in again." };
  await withTransaction(async (sql) => {
    const existing = await sql.query<{ email: string; data: unknown }>("select email, data from lumina_customers");
    const hashes = new Map<string, string>();
    for (const row of existing) {
      const data = asJson<{ passwordHash?: string }>(row.data);
      hashes.set(String(row.email).toLowerCase(), data.passwordHash || "");
    }
    const customers = snap.customers.map((c) => {
      const email = c.email.trim().toLowerCase();
      return { ...c, email, passwordHash: hashes.get(email) || "" };
    });
    await writeSnapshot(
      sql,
      { ...snap, customers, settings: { ...snap.settings, adminPasswordHash: "" } },
      false,
    );
    for (const o of snap.orders) {
      await sql.query(
        "insert into lumina_orders (order_id, customer_email, placed_at, data) values ($1, $2, $3, $4::jsonb) on conflict (order_id) do update set customer_email = excluded.customer_email, data = excluded.data",
        [o.orderId, o.buyer.email, o.timestamp, JSON.stringify(o)],
      );
    }
  });
  return { ok: true as const };
}

async function insertOrder(sql: Sql, order: Order) {
  await sql.query(
    "insert into lumina_orders (order_id, customer_email, placed_at, data) values ($1, $2, $3, $4::jsonb)",
    [order.orderId, order.buyer.email, order.timestamp, JSON.stringify(order)],
  );
  for (let i = 0; i < order.items.length; i++) {
    const line = order.items[i];
    await sql.query(
      "insert into lumina_order_items (order_id, line_no, product_id, name, price, quantity) values ($1, $2, $3, $4, $5, $6)",
      [order.orderId, i + 1, line.productId, line.name, line.price, line.quantity],
    );
  }
}

export async function placeOrder(input: {
  buyer: Order["buyer"];
  speed: "standard" | "express";
  paymentType: "cod" | "advance";
  couponCode: string;
  lines: { productId: string; variantKey: string; qty: number }[];
}) {
  const buyer = cleanBuyer(input.buyer);
  if (!buyer.name || !buyer.phone || !buyer.address || !buyer.city || !buyer.email.includes("@")) {
    return { ok: false as const, message: "Name, email, phone, city and address are required." };
  }
  if (!durableDb()) return { ok: false as const, local: true as const, message: "" };
  try {
    const placed = await withTransaction(async (sql) => {
      await ensureSeed(sql);
      const snap = await readSnapshot(sql);
      const settings = snap.settings;
      if (input.paymentType === "cod" && !settings.payments.cod) return { ok: false as const, message: "Cash on delivery is off." };
      if (input.paymentType === "advance" && !settings.payments.advance) return { ok: false as const, message: "Advance payment is off." };
      const items = [];
      for (const line of input.lines) {
        const product = snap.products.find((p) => p.id === line.productId && p.visible);
        if (!product) return { ok: false as const, message: "A piece in the bag is no longer listed." };
        const fresh = await sql.query<{ stock: number }>("select stock from lumina_products where id = $1", [product.id]);
        const stock = Number(fresh[0]?.stock ?? product.stock);
        if (line.qty > stock) return { ok: false as const, message: "Stock changed. Check the bag." };
        items.push({
          productId: product.id,
          name: product.title,
          variant: line.variantKey,
          price: priceOf(product, line.variantKey),
          quantity: line.qty,
          image: product.image,
        });
      }
      const subtotal = items.reduce((s, l) => s + l.price * l.quantity, 0);
      const applied = couponOff(snap.coupons, input.couponCode, subtotal);
      if (input.couponCode.trim() && applied.error) return { ok: false as const, message: applied.error };
      const fee = deliveryFee(settings, buyer.city, subtotal - applied.off, input.speed);
      const advanceDiscount =
        input.paymentType === "advance"
          ? Math.round(((subtotal - applied.off) * settings.payments.advanceDiscountPercent) / 100)
          : 0;
      const total = Math.max(0, subtotal - applied.off - advanceDiscount + fee);
      const count = await sql<{ n: number }>`select count(*)::int as n from lumina_orders`;
      const now = new Date().toISOString();
      const order: Order = {
        orderId: `LM-${1000 + Number(count[0]?.n || 0) + 1}`,
        timestamp: now,
        buyer,
        items,
        subtotal,
        deliveryCharges: fee,
        discountApplied: applied.off,
        advanceDiscount,
        totalAmount: total,
        shippingStatus: "Pending",
        trackingId: "",
        paymentMethod: input.paymentType === "cod" ? "Cash on Delivery" : "Advance (JazzCash / Easypaisa / Bank)",
        paymentType: input.paymentType,
        paymentStatus: "Unpaid",
        couponCode: applied.coupon?.code || "",
        speed: input.speed,
        timeline: [{ status: "Pending", timestamp: now, note: "Order placed" }],
      };
      for (const line of input.lines) {
        const updated = await sql.query<{ id: string; stock: number; data: unknown }>(
          "update lumina_products set stock = stock - $2, data = jsonb_set(data, '{stock}', to_jsonb(stock - $2)) where id = $1 and stock >= $2 returning id, stock, data",
          [line.productId, line.qty],
        );
        if (!updated.length) throw new Error("Stock changed. Check the bag.");
      }
      if (applied.coupon) {
        await sql.query(
          "update lumina_coupons set times_used = times_used + 1, data = jsonb_set(data, '{timesUsed}', to_jsonb(times_used + 1)) where code = $1",
          [applied.coupon.code],
        );
      }
      await insertOrder(sql, order);
      const products = snap.products.map((p) => {
        const used = input.lines.filter((l) => l.productId === p.id).reduce((s, l) => s + l.qty, 0);
        return used ? { ...p, stock: p.stock - used } : p;
      });
      return { ok: true as const, message: "Order placed.", orderId: order.orderId, order, products, settings };
    });
    if (placed.ok) {
      void sendOrderEmail(placed.settings, placed.order);
      return {
        ok: true as const,
        message: placed.message,
        orderId: placed.orderId,
        order: placed.order,
        products: placed.products,
      };
    }
    return placed;
  } catch (err) {
    if (err instanceof Error && err.message === "Stock changed. Check the bag.") {
      return { ok: false as const, message: err.message };
    }
    return { ok: false as const, message: "Could not place the order." };
  }
}

export async function addReview(review: Review) {
  const clean = cleanReview(review);
  if (!clean) return { ok: false as const, message: "Write a short note." };
  const sql = await getSql();
  const id = `rv_${randomBytes(8).toString("hex")}`;
  clean.id = id;
  await sql.query("insert into lumina_reviews (id, product_id, data) values ($1, $2, $3::jsonb)", [
    id,
    clean.productId,
    JSON.stringify(clean),
  ]);
  return { ok: true as const };
}

export async function addTicket(ticket: Ticket) {
  const clean = cleanTicket(ticket);
  if (!clean) return { ok: false as const, message: "Add a real email and a short message." };
  const sql = await getSql();
  const id = `tk_${randomBytes(8).toString("hex")}`;
  clean.id = id;
  await sql.query("insert into lumina_tickets (id, data) values ($1, $2::jsonb)", [id, JSON.stringify(clean)]);
  return { ok: true as const };
}

export async function addReturn(row: ReturnReq) {
  const clean = cleanReturn(row);
  const sql = await getSql();
  const orders = await sql.query<{ data: unknown }>("select data from lumina_orders where order_id = $1", [clean.orderId]);
  const order = orders[0] ? asJson<Order>(orders[0].data) : null;
  if (!order || order.buyer.email.toLowerCase() !== clean.email) return { ok: false as const, message: "No order matches that id and email." };
  const id = `rt_${randomBytes(8).toString("hex")}`;
  clean.id = id;
  await sql.query("insert into lumina_returns (id, data) values ($1, $2::jsonb)", [id, JSON.stringify(clean)]);
  return { ok: true as const, message: "" };
}

export async function registerCustomer(input: { name: string; email: string; phone: string; address: string; city: string; password: string; marketing: boolean }) {
  const email = input.email.trim().toLowerCase();
  if (!email.includes("@") || passwordIssue(input.password)) return { ok: false as const, message: passwordIssue(input.password) || "Use a real email." };
  const sql = await getSql();
  const existing = await sql.query("select email from lumina_customers where email = $1", [email]);
  if (existing.length) return { ok: false as const, message: "An account with that email already exists." };
  const customer = {
    name: input.name.trim(),
    email,
    phone: input.phone.trim(),
    address: input.address.trim(),
    city: input.city.trim(),
    passwordHash: hashPassword(input.password),
    joined: new Date().toISOString(),
    marketing: input.marketing,
  };
  await sql.query("insert into lumina_customers (email, data) values ($1, $2::jsonb)", [email, JSON.stringify(customer)]);
  setCustomerCookie(email);
  const { passwordHash: _hidden, ...safe } = customer;
  return { ok: true as const, customer: safe };
}

export async function loginCustomer(email: string, password: string) {
  const key = email.trim().toLowerCase();
  const sql = await getSql();
  await ensureGuardTables(sql);
  if (await locked(sql, `cust:${key}`)) return { ok: false as const, message: "Too many attempts. Try again in a few minutes." };
  const rows = await sql.query<{ data: unknown }>("select data from lumina_customers where email = $1", [key]);
  const found = rows[0] ? asJson<{ passwordHash: string; name: string; email: string; phone: string; address: string; city: string; joined: string; marketing: boolean }>(rows[0].data) : null;
  const matches = checkPassword(password, found?.passwordHash || DUMMY_PASSWORD_HASH);
  if (!found || !matches) {
    await noteFail(sql, `cust:${key}`);
    return { ok: false as const, message: "Email or password is incorrect." };
  }
  await clearFails(sql, `cust:${key}`);
  setCustomerCookie(found.email);
  const { passwordHash: _hidden, ...safe } = found;
  return { ok: true as const, customer: safe };
}

const RESET_OK = "If an account exists for that email, a reset code is on its way.";

export async function requestPasswordReset(email: string) {
  const key = email.trim().toLowerCase();
  if (!key.includes("@")) return { ok: true as const, message: RESET_OK };
  if (!envValue("RESEND_API_KEY")) return { ok: false as const, message: "Password reset email is not set up yet." };
  const sql = await getSql();
  await ensureGuardTables(sql);
  const recent = await sql.query<{ sent_at: string }>("select sent_at from lumina_resets where email = $1", [key]);
  const sentAt = recent[0]?.sent_at ? new Date(recent[0].sent_at).getTime() : 0;
  if (sentAt && Date.now() - sentAt < 60_000) return { ok: true as const, message: RESET_OK };
  const rows = await sql.query("select email from lumina_customers where email = $1", [key]);
  if (!rows.length) {
    hashPassword("missing-account");
    return { ok: true as const, message: RESET_OK };
  }
  const code = String(randomBytes(4).readUInt32BE(0) % 900000 + 100000);
  const exp = new Date(Date.now() + 1000 * 60 * 30).toISOString();
  await sql.query(
    `insert into lumina_resets (email, code_hash, expires_at, attempts, sent_at)
     values ($1, $2, $3, 0, now())
     on conflict (email) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0, sent_at = now()`,
    [key, hashPassword(code), exp],
  );
  const snap = await readSnapshot(sql);
  const mailed = await postResend("/emails", {
    from: fromAddress(snap.settings.storeName),
    to: [key],
    subject: `${snap.settings.storeName} password reset`,
    html: mailShell(
      snap.settings,
      `<p>Your reset code is <strong>${esc(code)}</strong>. It expires in 30 minutes. If you did not ask for this, ignore the email.</p>`,
    ),
  });
  if (!mailed.ok) {
    await sql.query("delete from lumina_resets where email = $1", [key]);
    return { ok: false as const, message: "Could not send the reset email. Try again shortly." };
  }
  return { ok: true as const, message: RESET_OK };
}

export async function setCustomerPassword(email: string, password: string, code: string) {
  const issue = passwordIssue(password);
  if (issue) return { ok: false as const, message: issue };
  const key = email.trim().toLowerCase();
  const token = code.trim();
  if (!/^\d{6}$/.test(token)) return { ok: false as const, message: "That code is not valid." };
  const sql = await getSql();
  await ensureGuardTables(sql);
  const rows = await sql.query<{ code_hash: string; expires_at: string; attempts: number; data?: unknown }>(
    "select code_hash, expires_at, attempts from lumina_resets where email = $1",
    [key],
  );
  const reset = rows[0];
  if (!reset || new Date(reset.expires_at).getTime() < Date.now() || Number(reset.attempts) >= 5) {
    return { ok: false as const, message: "That code is not valid." };
  }
  if (!checkPassword(token, reset.code_hash)) {
    await sql.query("update lumina_resets set attempts = attempts + 1 where email = $1", [key]);
    return { ok: false as const, message: "That code is not valid." };
  }
  const customers = await sql.query<{ data: unknown }>("select data from lumina_customers where email = $1", [key]);
  if (!customers.length) return { ok: false as const, message: "That code is not valid." };
  const found = asJson<Record<string, unknown>>(customers[0].data);
  found.passwordHash = hashPassword(password);
  await sql.query("update lumina_customers set data = $2::jsonb where email = $1", [key, JSON.stringify(found)]);
  await sql.query("delete from lumina_resets where email = $1", [key]);
  return { ok: true as const, message: "" };
}

export async function trackOrder(orderId: string, email: string) {
  const sql = await getSql();
  const rows = await sql.query<{ data: unknown }>("select data from lumina_orders where order_id = $1", [orderId.trim()]);
  const order = rows[0] ? asJson<Order>(rows[0].data) : null;
  if (!order || order.buyer.email.toLowerCase() !== email.trim().toLowerCase()) return { ok: false as const, message: "No order matches that id and email." };
  return { ok: true as const, order };
}

export async function mySession() {
  const email = readCustomerEmail();
  if (!email) return { ok: false as const };
  const sql = await getSql();
  const rows = await sql.query<{ data: unknown }>("select data from lumina_customers where email = $1", [email]);
  const found = rows[0]
    ? asJson<{ passwordHash?: string; name: string; email: string; phone: string; address: string; city: string; joined: string; marketing: boolean }>(rows[0].data)
    : null;
  if (!found) return { ok: false as const };
  const orders = (await sql.query<{ data: unknown }>("select data from lumina_orders where lower(customer_email) = $1 order by placed_at desc", [email])).map((r) => asJson<Order>(r.data));
  return {
    ok: true as const,
    customer: {
      name: found.name,
      email: found.email,
      phone: found.phone,
      address: found.address,
      city: found.city,
      joined: found.joined,
      marketing: found.marketing,
    },
    orders,
  };
}

function esc(value: string) {
  const amp = String.fromCharCode(38);
  return value
    .replaceAll(amp, amp + "amp;")
    .replaceAll("<", amp + "lt;")
    .replaceAll(">", amp + "gt;")
    .replaceAll('"', amp + "quot;")
    .replaceAll("'", amp + "#39;");
}

function absUrl(value: string) {
  const url = value.trim();
  if (url.startsWith("https://")) return url;
  if (url.startsWith("/")) {
    const host = envValue("VERCEL_PROJECT_PRODUCTION_URL") || envValue("VERCEL_URL");
    if (host) return `https://${host}${url}`;
  }
  return "";
}

function fromAddress(storeName: string) {
  const set = envValue("RESEND_FROM");
  if (set) return set;
  const name = storeName.replace(/[<>"]/g, "").trim().slice(0, 40) || "Store";
  return `${name} <onboarding@resend.dev>`;
}

function mailShell(settings: Settings, inner: string) {
  const logo = absUrl(settings.logo || "/media/logo.png");
  const poster = absUrl(settings.emailPoster || "");
  return `<!doctype html><html><body style="margin:0;background:#f4efe9;color:#2c2422;font-family:Georgia,serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4efe9;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffaf7;border:1px solid #eadfd6;border-radius:24px;overflow:hidden;">
        <tr><td style="padding:28px 28px 8px;text-align:center;">
          ${logo ? `<img src="${esc(logo)}" alt="" width="56" height="56" style="display:block;margin:0 auto 12px;object-fit:contain;">` : ""}
          <p style="margin:0;font-size:28px;letter-spacing:-0.03em;">${esc(settings.storeName)}</p>
          <p style="margin:6px 0 0;font-family:Arial,sans-serif;font-size:13px;color:#8d7b74;">${esc(settings.tagline || settings.storeType)}</p>
        </td></tr>
        ${poster ? `<tr><td style="padding:16px 28px 0;"><img src="${esc(poster)}" alt="" width="504" style="display:block;width:100%;height:auto;border-radius:16px;"></td></tr>` : ""}
        <tr><td style="padding:20px 28px 28px;font-family:Arial,sans-serif;font-size:15px;line-height:1.5;">${inner}</td></tr>
      </table>
      <p style="font-family:Arial,sans-serif;font-size:12px;color:#8d7b74;">${esc(settings.storeName)}</p>
    </td></tr>
  </table></body></html>`;
}

function productRows(settings: Settings, lines: { name: string; image?: string; quantity: number; price: number; variant?: string }[]) {
  return lines
    .map((line) => {
      const image = absUrl(line.image || "");
      return `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #eadfd6;">
          <table role="presentation" width="100%"><tr>
            <td width="72">${image ? `<img src="${esc(image)}" alt="" width="64" height="64" style="display:block;border-radius:12px;object-fit:cover;">` : ""}</td>
            <td style="font-family:Arial,sans-serif;font-size:14px;">
              <strong>${esc(line.name)}</strong>
              ${line.variant ? `<br><span style="color:#8d7b74;">${esc(line.variant)}</span>` : ""}
              <br>${line.quantity} × ${esc(money(line.price, settings.currency))}
            </td>
          </tr></table>
        </td>
      </tr>`;
    })
    .join("");
}

async function postResend(path: string, payload: unknown) {
  const key = envValue("RESEND_API_KEY");
  if (!key) return { ok: false as const, message: "Add RESEND_API_KEY on Vercel, then redeploy." };
  const res = await fetch(`https://api.resend.com${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    return { ok: false as const, message: "The email service refused the message." };
  }
  return { ok: true as const, message: "Sent." };
}

export async function sendOrderEmail(settings: Settings, order: Order) {
  const rows = productRows(settings, order.items);
  const inner = `
    <p style="margin:0 0 8px;">Hello ${esc(order.buyer.name)},</p>
    <p style="margin:0 0 16px;color:#8d7b74;">Your order <strong style="color:#2c2422;">${esc(order.orderId)}</strong> is in. ${esc(order.paymentMethod)}.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
    <p style="margin:16px 0 0;"><strong>Total ${esc(money(order.totalAmount, settings.currency))}</strong></p>
    <p style="margin:8px 0 0;color:#8d7b74;">${esc(order.buyer.address)}, ${esc(order.buyer.city)}</p>`;
  return postResend("/emails", {
    from: fromAddress(settings.storeName),
    to: [order.buyer.email],
    subject: `${settings.storeName} · ${order.orderId}`,
    html: mailShell(settings, inner),
  });
}

export async function sendCampaignMail(subject: string, body: string) {
  if (!deskOpen()) return { ok: false as const, message: "Sign in again." };
  const snap = await readSnapshot();
  const settings = snap.settings;
  const people = snap.customers.filter((c) => c.marketing && c.email.includes("@"));
  if (!people.length) return { ok: false as const, message: "No customer has opted in." };
  const shelf = snap.products.filter((p) => p.visible).slice(0, 4);
  const rows = productRows(
    settings,
    shelf.map((p) => ({ name: p.title, image: p.image, quantity: 1, price: p.price })),
  );
  const inner = `
    <p style="margin:0 0 16px;white-space:pre-wrap;">${esc(body)}</p>
    ${rows ? `<p style="margin:0 0 8px;font-size:12px;letter-spacing:0.16em;text-transform:uppercase;color:#a56b62;">In the shop</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>` : ""}`;
  const html = mailShell(settings, inner);
  const from = fromAddress(settings.storeName);
  const letters = people.slice(0, 100).map((c) => ({
    from,
    to: [c.email],
    subject: subject.trim() || settings.storeName,
    html,
  }));
  return postResend("/emails/batch", letters);
}
