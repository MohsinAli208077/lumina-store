import { create } from "zustand";
import { persist } from "zustand/middleware";
import { slugify, uid, unitPrice } from "@/lib/format";
import {
  addReturnRemote,
  addReviewRemote,
  addTicketRemote,
  loadAdminCatalog,
  loadPublicCatalog,
  loginDesk,
  loginRemote,
  logoutCustomerRemote,
  logoutDesk,
  placeOrderRemote,
  registerRemote,
  requestResetRemote,
  resetPasswordRemote,
  saveAdminCatalog,
  sessionRemote,
} from "@/lib/catalog";
import {
  defaultCategories,
  defaultCoupons,
  defaultHero,
  defaultNotes,
  defaultProducts,
  defaultReviews,
  defaultSettings,
} from "@/lib/seed";
import type {
  CartLine,
  Category,
  Coupon,
  Customer,
  EmailDraft,
  HeroSlide,
  Note,
  Order,
  OrderStatus,
  Product,
  ResetCode,
  ReturnReq,
  Review,
  Settings,
  Ticket,
} from "@/lib/types";

export type Snapshot = {
  settings: Settings;
  categories: Category[];
  products: Product[];
  orders: Order[];
  customers: Customer[];
  coupons: Coupon[];
  reviews: Review[];
  tickets: Ticket[];
  returns: ReturnReq[];
  notes: Note[];
  hero: HeroSlide[];
  drafts: EmailDraft[];
};

type State = Snapshot & {
  hydrated: boolean;
  cart: CartLine[];
  wishlist: string[];
  customerEmail: string | null;
  customerReady: boolean;
  adminOn: boolean;
  syncError: string;
  resets: ResetCode[];
  markHydrated: () => void;
  patchSettings: (patch: Partial<Settings>) => void;
  patchPayments: (patch: Partial<Settings["payments"]>) => void;
  patchShipping: (patch: Partial<Settings["shipping"]>) => void;
  patchPromo: (patch: Partial<Settings["promo"]>) => void;
  patchCms: (patch: Partial<Settings["cms"]>) => void;
  patchMaintenance: (patch: Partial<Settings["maintenance"]>) => void;
  loginAdmin: (email: string, password: string) => Promise<string>;
  logoutAdmin: () => void;
  changeAdmin: (email: string, password: string) => void;
  registerCustomer: (input: Omit<Customer, "passwordHash" | "joined"> & { password: string }) => Promise<string | null>;
  loginCustomer: (email: string, password: string) => Promise<string | null>;
  logoutCustomer: () => void;
  requestReset: (email: string) => Promise<string | null>;
  confirmReset: (email: string, code: string, password: string) => Promise<string | null>;
  saveCategory: (cat: Category) => void;
  deleteCategory: (id: string) => void;
  moveCategory: (id: string, dir: -1 | 1) => void;
  moveProduct: (id: string, dir: -1 | 1) => void;
  addIdeas: (names: string[]) => number;
  saveProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;
  duplicateProduct: (id: string) => void;
  quickProduct: (id: string, patch: { price?: number; stock?: number; visible?: boolean }) => void;
  importProducts: (rows: Partial<Product>[]) => { added: number; updated: number };
  addToCart: (productId: string, variantKey: string, qty?: number) => string | null;
  setQty: (productId: string, variantKey: string, qty: number) => void;
  clearCart: () => void;
  toggleWish: (id: string) => void;
  placeOrder: (input: {
    buyer: Order["buyer"];
    speed: "standard" | "express";
    paymentType: "cod" | "advance";
    couponCode: string;
  }) => Promise<{ ok: boolean; message: string; orderId?: string }>;
  updateOrder: (orderId: string, patch: Partial<Order> & { timelineNote?: string }) => void;
  saveReview: (review: Omit<Review, "id" | "date" | "approved" | "featured"> & { id?: string }) => void;
  moderateReview: (id: string, patch: Partial<Review>) => void;
  deleteReview: (id: string) => void;
  saveTicket: (ticket: Omit<Ticket, "id" | "timestamp" | "status" | "adminNote">) => void;
  updateTicket: (id: string, patch: Partial<Ticket>) => void;
  saveReturn: (input: Omit<ReturnReq, "id" | "requestedDate" | "returnStatus" | "refundStatus" | "adminNotes">) => Promise<string | null>;
  updateReturn: (id: string, patch: Partial<ReturnReq>) => void;
  addNote: (note: Omit<Note, "id" | "createdAt">) => void;
  deleteNote: (id: string) => void;
  saveCoupon: (coupon: Coupon) => void;
  deleteCoupon: (code: string) => void;
  setHero: (hero: HeroSlide[]) => void;
  queueEmail: (draft: Omit<EmailDraft, "id" | "createdAt">) => void;
  replaceAll: (snap: Snapshot) => void;
};

function blank(): Snapshot {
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

export function priceOf(product: Product, key: string) {
  return unitPrice(product.price, product.variants, key);
}

export function deliveryFee(settings: Settings, city: string, subtotal: number, speed: "standard" | "express") {
  if (subtotal >= settings.shipping.freeOver && speed === "standard") return 0;
  const cityRate = settings.shipping.cities.find(
    (c) => c.enabled && c.city.toLowerCase() === city.toLowerCase(),
  );
  const base = cityRate ? cityRate.fee : settings.shipping.standardFee;
  if (speed === "express") return base + Math.max(0, settings.shipping.expressFee - settings.shipping.standardFee);
  return base;
}

export function couponOff(coupons: Coupon[], code: string, subtotal: number) {
  const coupon = coupons.find((c) => c.code.toLowerCase() === code.trim().toLowerCase());
  if (!coupon || !coupon.active) return { off: 0, error: code.trim() ? "That code is not active." : "" };
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) return { off: 0, error: "That code has expired." };
  if (coupon.usageLimit > 0 && coupon.timesUsed >= coupon.usageLimit) return { off: 0, error: "That code is used up." };
  if (subtotal < coupon.minOrderValue) return { off: 0, error: `Minimum order is ${coupon.minOrderValue}.` };
  const off =
    coupon.discountType === "percentage"
      ? Math.round((subtotal * coupon.discountValue) / 100)
      : coupon.discountValue;
  return { off: Math.min(off, subtotal), error: "", coupon };
}

let mute = false;

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...blank(),
      hydrated: false,
      cart: [],
      wishlist: [],
      customerEmail: null,
      customerReady: false,
      adminOn: false,
      syncError: "",
      resets: [],
      markHydrated: () => set({ hydrated: true }),
      patchSettings: (patch) => set({ settings: { ...get().settings, ...patch } }),
      patchPayments: (patch) =>
        set({ settings: { ...get().settings, payments: { ...get().settings.payments, ...patch } } }),
      patchShipping: (patch) =>
        set({ settings: { ...get().settings, shipping: { ...get().settings.shipping, ...patch } } }),
      patchPromo: (patch) => set({ settings: { ...get().settings, promo: { ...get().settings.promo, ...patch } } }),
      patchCms: (patch) => set({ settings: { ...get().settings, cms: { ...get().settings.cms, ...patch } } }),
      patchMaintenance: (patch) =>
        set({ settings: { ...get().settings, maintenance: { ...get().settings.maintenance, ...patch } } }),
      loginAdmin: async (email, password) => {
        const res = await loginDesk({ data: { email, password } });
        if (!res.ok) return res.message;
        const full = await loadAdminCatalog();
        if (!full.ok) return full.message || "Could not open the desk.";
        mute = true;
        set({ ...full.snapshot, adminOn: true });
        mute = false;
        return "";
      },
      logoutAdmin: () => {
        set({ adminOn: false });
        void logoutDesk();
      },
      changeAdmin: (email) =>
        set({
          settings: {
            ...get().settings,
            adminEmail: email.trim().toLowerCase(),
            adminPasswordHash: "",
          },
        }),
      registerCustomer: async (input) => {
        const res = await registerRemote({ data: input });
        if (!res.ok) return res.message;
        set({
          customers: [...get().customers.filter((c) => c.email !== res.customer.email), { ...res.customer, passwordHash: "" }],
          customerEmail: res.customer.email,
        });
        return null;
      },
      loginCustomer: async (email, password) => {
        const res = await loginRemote({ data: { email, password } });
        if (!res.ok) return res.message;
        set({
          customers: [...get().customers.filter((c) => c.email !== res.customer.email), { ...res.customer, passwordHash: "" }],
          customerEmail: res.customer.email,
        });
        return null;
      },
      logoutCustomer: () => {
        set({ customerEmail: null });
        void logoutCustomerRemote();
      },
      requestReset: async (email) => {
        const res = await requestResetRemote({ data: { email } });
        return res.ok ? null : res.message;
      },
      confirmReset: async (email, code, password) => {
        const key = email.trim().toLowerCase();
        if (password.length < 8) return "Password must be at least 8 characters.";
        const saved = await resetPasswordRemote({ data: { email: key, password, code } });
        if (!saved.ok) return saved.message;
        set({ resets: get().resets.filter((r) => r.email !== key) });
        return null;
      },
      saveCategory: (cat) => {
        const list = get().categories;
        const idx = list.findIndex((c) => c.id === cat.id);
        if (idx === -1) set({ categories: [...list, cat] });
        else set({ categories: list.map((c) => (c.id === cat.id ? cat : c)) });
      },
      deleteCategory: (id) => set({ categories: get().categories.filter((c) => c.id !== id) }),
      moveCategory: (id, dir) => {
        const list = [...get().categories];
        const i = list.findIndex((c) => c.id === id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= list.length) return;
        const [row] = list.splice(i, 1);
        list.splice(j, 0, row);
        set({ categories: list });
      },
      moveProduct: (id, dir) => {
        const list = [...get().products];
        const i = list.findIndex((p) => p.id === id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= list.length) return;
        const [row] = list.splice(i, 1);
        list.splice(j, 0, row);
        set({ products: list });
      },
      addIdeas: (names) => {
        const have = new Set(get().categories.map((c) => c.slug));
        const next = [...get().categories];
        let added = 0;
        for (const name of names) {
          const slug = slugify(name);
          if (have.has(slug)) continue;
          have.add(slug);
          next.push({ id: uid("cat"), name, slug, visible: true });
          added += 1;
        }
        set({ categories: next });
        return added;
      },
      saveProduct: (product) => {
        const list = get().products;
        const idx = list.findIndex((p) => p.id === product.id);
        if (idx === -1) set({ products: [product, ...list] });
        else set({ products: list.map((p) => (p.id === product.id ? product : p)) });
      },
      deleteProduct: (id) => set({ products: get().products.filter((p) => p.id !== id) }),
      duplicateProduct: (id) => {
        const src = get().products.find((p) => p.id === id);
        if (!src) return;
        const copy: Product = {
          ...src,
          id: uid("p"),
          slug: `${src.slug}-copy`,
          sku: `${src.sku}-COPY`,
          title: `${src.title} (copy)`,
          visible: false,
          variants: src.variants.map((v) => ({ ...v, values: v.values.map((x) => ({ ...x })) })),
        };
        set({ products: [copy, ...get().products] });
      },
      quickProduct: (id, patch) =>
        set({
          products: get().products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        }),
      importProducts: (rows) => {
        let added = 0;
        let updated = 0;
        const products = [...get().products];
        for (const row of rows) {
          const sku = (row.sku || "").trim();
          const title = (row.title || "").trim();
          if (!title) continue;
          const existing = sku ? products.findIndex((p) => p.sku === sku) : -1;
          if (existing >= 0) {
            products[existing] = {
              ...products[existing],
              title,
              price: Number(row.price ?? products[existing].price),
              stock: Number(row.stock ?? products[existing].stock),
              description: row.description || products[existing].description,
              category: row.category || products[existing].category,
              image: row.image || products[existing].image,
            };
            updated += 1;
          } else {
            const slugBase = slugify(title);
            const slug = products.some((p) => p.slug === slugBase) ? `${slugBase}-${uid("s").slice(-3)}` : slugBase;
            products.unshift({
              id: uid("p"),
              slug,
              title,
              subtitle: "",
              category: row.category || "general",
              price: Number(row.price || 0),
              sku: sku || uid("SKU").toUpperCase(),
              stock: Number(row.stock || 0),
              lowStock: 5,
              features: [],
              description: row.description || "",
              instructions: "",
              image: row.image || "/media/hero.jpg",
              gallery: [],
              variants: [],
              visible: true,
              featured: false,
            });
            added += 1;
          }
        }
        set({ products });
        return { added, updated };
      },
      addToCart: (productId, key, qty = 1) => {
        const product = get().products.find((p) => p.id === productId && p.visible);
        if (!product) return "That piece is not available.";
        const cart = [...get().cart];
        const line = cart.find((l) => l.productId === productId && l.variantKey === key);
        const nextQty = (line?.qty || 0) + qty;
        if (nextQty > product.stock) return "Not enough stock for that quantity.";
        if (line) line.qty = nextQty;
        else cart.push({ productId, variantKey: key, qty });
        set({ cart });
        return null;
      },
      setQty: (productId, key, qty) => {
        if (qty <= 0) {
          set({ cart: get().cart.filter((l) => !(l.productId === productId && l.variantKey === key)) });
          return;
        }
        const product = get().products.find((p) => p.id === productId);
        const safe = Math.min(qty, product?.stock ?? qty);
        set({
          cart: get().cart.map((l) =>
            l.productId === productId && l.variantKey === key ? { ...l, qty: safe } : l,
          ),
        });
      },
      clearCart: () => set({ cart: [] }),
      toggleWish: (id) => {
        const has = get().wishlist.includes(id);
        set({ wishlist: has ? get().wishlist.filter((x) => x !== id) : [...get().wishlist, id] });
      },
      placeOrder: async ({ buyer, speed, paymentType, couponCode }) => {
        const { cart, products, settings, coupons } = get();
        if (!cart.length) return { ok: false, message: "Your bag is empty." };
        const remote = await placeOrderRemote({
          data: {
            buyer,
            speed,
            paymentType,
            couponCode,
            lines: cart.map((line) => ({ productId: line.productId, variantKey: line.variantKey, qty: line.qty })),
          },
        });
        if (remote.ok) {
          mute = true;
          set({
            orders: [remote.order, ...get().orders.filter((o) => o.orderId !== remote.order.orderId)],
            products: remote.products,
            cart: [],
          });
          mute = false;
          return { ok: true, message: remote.message, orderId: remote.orderId };
        }
        if (!("local" in remote && remote.local)) return { ok: false, message: remote.message };
        if (!buyer.name || !buyer.phone || !buyer.address || !buyer.city || !buyer.email.includes("@")) {
          return { ok: false, message: "Name, email, phone, city and address are required." };
        }
        const items = cart.map((line) => {
          const product = products.find((p) => p.id === line.productId);
          if (!product) return null;
          return {
            productId: product.id,
            name: product.title,
            variant: line.variantKey,
            price: priceOf(product, line.variantKey),
            quantity: line.qty,
            image: product.image,
          };
        });
        if (items.some((i) => !i)) return { ok: false, message: "A piece in the bag is no longer listed." };
        const lines = items.filter((i): i is NonNullable<typeof i> => Boolean(i));
        const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
        const applied = couponOff(coupons, couponCode, subtotal);
        if (couponCode.trim() && applied.error) return { ok: false, message: applied.error };
        const fee = deliveryFee(settings, buyer.city, subtotal - applied.off, speed);
        const advanceDiscount =
          paymentType === "advance" ? Math.round(((subtotal - applied.off) * settings.payments.advanceDiscountPercent) / 100) : 0;
        const total = Math.max(0, subtotal - applied.off - advanceDiscount + fee);
        const orderId = `LM-${1000 + get().orders.length + 1}`;
        const now = new Date().toISOString();
        const order: Order = {
          orderId,
          timestamp: now,
          buyer,
          items: lines,
          subtotal,
          deliveryCharges: fee,
          discountApplied: applied.off,
          advanceDiscount,
          totalAmount: total,
          shippingStatus: "Pending",
          trackingId: "",
          paymentMethod: paymentType === "cod" ? "Cash on Delivery" : "Advance (JazzCash / Easypaisa / Bank)",
          paymentType,
          paymentStatus: "Unpaid",
          couponCode: applied.coupon?.code || "",
          speed,
          timeline: [{ status: "Pending", timestamp: now, note: "Order placed" }],
        };
        set({
          orders: [order, ...get().orders],
          products: products.map((p) => {
            const used = cart.filter((l) => l.productId === p.id).reduce((s, l) => s + l.qty, 0);
            return used ? { ...p, stock: Math.max(0, p.stock - used) } : p;
          }),
          coupons: coupons.map((c) => (applied.coupon && c.code === applied.coupon.code ? { ...c, timesUsed: c.timesUsed + 1 } : c)),
          cart: [],
        });
        return { ok: true, message: "Order placed.", orderId };
      },
      updateOrder: (orderId, patch) =>
        set({
          orders: get().orders.map((o) => {
            if (o.orderId !== orderId) return o;
            const next = { ...o, ...patch };
            if (patch.shippingStatus && patch.shippingStatus !== o.shippingStatus) {
              next.timeline = [
                ...o.timeline,
                {
                  status: patch.shippingStatus,
                  timestamp: new Date().toISOString(),
                  note: patch.timelineNote || `Marked ${patch.shippingStatus}`,
                },
              ];
            }
            return next;
          }),
        }),
      saveReview: (review) => {
        if (review.id) {
          set({ reviews: get().reviews.map((r) => (r.id === review.id ? { ...r, ...review } : r)) });
          return;
        }
        set({
          reviews: [
            {
              id: uid("rv"),
              productId: review.productId,
              name: review.name,
              rating: review.rating,
              comment: review.comment,
              date: new Date().toISOString().slice(0, 10),
              approved: false,
              featured: false,
            },
            ...get().reviews,
          ],
        });
        const saved = get().reviews[0];
        void addReviewRemote({ data: saved });
      },
      moderateReview: (id, patch) => set({ reviews: get().reviews.map((r) => (r.id === id ? { ...r, ...patch } : r)) }),
      deleteReview: (id) => set({ reviews: get().reviews.filter((r) => r.id !== id) }),
      saveTicket: (ticket) => {
        const row: Ticket = {
          id: uid("tk"),
          ...ticket,
          status: "Open",
          timestamp: new Date().toISOString(),
          adminNote: "",
        };
        set({ tickets: [row, ...get().tickets] });
        void addTicketRemote({ data: row });
      },
      updateTicket: (id, patch) => set({ tickets: get().tickets.map((t) => (t.id === id ? { ...t, ...patch } : t)) }),
      saveReturn: async (input) => {
        const id = uid("rt");
        const row: ReturnReq = {
          ...input,
          id,
          requestedDate: new Date().toISOString(),
          returnStatus: "Requested",
          refundStatus: "Pending",
          adminNotes: "",
        };
        const res = await addReturnRemote({ data: row });
        if (!res.ok) return res.message;
        set({ returns: [row, ...get().returns] });
        return null;
      },
      updateReturn: (id, patch) => set({ returns: get().returns.map((r) => (r.id === id ? { ...r, ...patch } : r)) }),
      addNote: (note) =>
        set({ notes: [{ ...note, id: uid("nt"), createdAt: new Date().toISOString() }, ...get().notes] }),
      deleteNote: (id) => set({ notes: get().notes.filter((n) => n.id !== id) }),
      saveCoupon: (coupon) => {
        const code = coupon.code.trim().toUpperCase();
        const next = { ...coupon, code };
        const list = get().coupons;
        if (list.some((c) => c.code === code)) set({ coupons: list.map((c) => (c.code === code ? next : c)) });
        else set({ coupons: [next, ...list] });
      },
      deleteCoupon: (code) => set({ coupons: get().coupons.filter((c) => c.code !== code) }),
      setHero: (hero) => set({ hero }),
      queueEmail: (draft) =>
        set({ drafts: [{ ...draft, id: uid("em"), createdAt: new Date().toISOString() }, ...get().drafts] }),
      replaceAll: (snap) => set({ ...snap }),
    }),
    {
      name: "lumina-public-v3",
      partialize: (s) => ({
        cart: s.cart,
        wishlist: s.wishlist,
        customerEmail: s.customerEmail,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) state.adminOn = false;
        if (state && !state.settings.theme) state.settings.theme = "lumina";
        if (state && state.settings.showWhatsapp === undefined) state.settings.showWhatsapp = true;
        void restoreCustomer();
      },
    },
  ),
);

function snapshotOf(s: State): Snapshot {
  return {
    settings: s.settings,
    categories: s.categories,
    products: s.products,
    orders: s.orders,
    customers: s.customers,
    coupons: s.coupons,
    reviews: s.reviews,
    tickets: s.tickets,
    returns: s.returns,
    notes: s.notes,
    hero: s.hero,
    drafts: s.drafts,
  };
}

let pushTimer: ReturnType<typeof setTimeout> | undefined;
useStore.subscribe((state, prev) => {
  if (mute || !state.adminOn) return;
  if (
    state.settings === prev.settings &&
    state.categories === prev.categories &&
    state.products === prev.products &&
    state.orders === prev.orders &&
    state.customers === prev.customers &&
    state.coupons === prev.coupons &&
    state.reviews === prev.reviews &&
    state.tickets === prev.tickets &&
    state.returns === prev.returns &&
    state.notes === prev.notes &&
    state.hero === prev.hero &&
    state.drafts === prev.drafts
  ) {
    return;
  }
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    void saveAdminCatalog({ data: snapshotOf(useStore.getState()) }).then((res) => {
      useStore.setState({ syncError: res.ok ? "" : res.message });
    });
  }, 350);
});

export async function restoreCustomer() {
  try {
    const res = await sessionRemote();
    if (useStore.getState().adminOn) {
      useStore.setState({ customerReady: true });
      return;
    }
    if (!res.ok) {
      if (!useStore.getState().adminOn) useStore.setState({ customerEmail: null, customerReady: true });
      else useStore.setState({ customerReady: true });
      return;
    }
    if (useStore.getState().adminOn) {
      useStore.setState({ customerReady: true });
      return;
    }
    const customer = { ...res.customer, passwordHash: "" };
    useStore.setState({
      customerEmail: customer.email,
      customers: [...useStore.getState().customers.filter((c) => c.email !== customer.email), customer],
      orders: res.orders,
      customerReady: true,
    });
  } catch {
    useStore.setState({ customerReady: true });
  }
}

export async function hydrateCatalog() {
  try {
    const pub = await loadPublicCatalog();
    if (!pub.durable || useStore.getState().adminOn) return;
    mute = true;
    useStore.setState({
      settings: { ...useStore.getState().settings, ...pub.settings, adminPasswordHash: useStore.getState().settings.adminPasswordHash },
      categories: pub.categories,
      products: pub.products,
      coupons: pub.coupons,
      reviews: pub.reviews,
      notes: pub.notes,
      hero: pub.hero,
      hydrated: true,
    });
    mute = false;
  } catch {
    useStore.setState({ hydrated: true });
  }
}

export function visibleProducts(products: Product[], categories: Category[]) {
  const open = new Set(categories.filter((c) => c.visible).map((c) => c.slug));
  return products.filter((p) => p.visible && (open.has(p.category) || !p.category));
}

export function ratingFor(reviews: Review[], productId: string) {
  const list = reviews.filter((r) => r.productId === productId && r.approved);
  if (!list.length) return { avg: 0, count: 0 };
  const avg = list.reduce((s, r) => s + r.rating, 0) / list.length;
  return { avg, count: list.length };
}

export type { OrderStatus };
