import { useEffect, useMemo, useState } from "react";
import { useScrollLock } from "@/components/frame";
import { money, slugify, uid } from "@/lib/format";
import { useStore } from "@/lib/store";
import { sendCampaign } from "@/lib/catalog";
import { CATEGORY_IDEAS, ORDER_STATUSES, STORE_TYPES, THEMES, type Coupon, type HeroSlide, type Product } from "@/lib/types";

const TABS = [
  "Desk",
  "Products",
  "Categories",
  "Orders",
  "Customers",
  "Coupons",
  "Promotions",
  "Payments",
  "Shipping",
  "Reviews",
  "Returns",
  "Care",
  "Email",
  "Inventory",
  "Hero",
  "Logo",
  "Themes",
  "Settings",
  "Data",
] as const;

export function AdminDesk() {
  const login = useStore((s) => s.loginAdmin);
  const logout = useStore((s) => s.logoutAdmin);
  const settings = useStore((s) => s.settings);
  const syncError = useStore((s) => s.syncError);
  const [passed, setPassed] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]>("Desk");
  useEffect(() => {
    logout();
    return () => logout();
  }, [logout]);
  if (!passed) {
    return (
      <div className="grid min-h-screen place-items-center px-4">
        <form
          className="menu-sheet w-full max-w-md rounded-[2rem] p-8"
          onSubmit={async (e) => {
            e.preventDefault();
            const message = await login(email, password);
            if (!message) setPassed(true);
            else setErr(message);
          }}
        >
          <p className="text-xs tracking-[0.2em] uppercase text-rose-deep">{settings.storeName}</p>
          <h1 className="display mt-2 text-5xl">Desk</h1>
          <p className="muted mt-2 text-sm">The old store was not changed. This is a new atelier.</p>
          <div className="mt-5 grid gap-3">
            <input className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
            <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
            <button className="btn btn-rose">Sign in</button>
            {err && <p className="text-sm text-rose-deep">{err}</p>}
          </div>
        </form>
      </div>
    );
  }
  return (
    <div className="min-h-screen md:grid md:grid-cols-[220px_1fr]">
      <aside className="glass m-3 rounded-[1.5rem] p-3 md:sticky md:top-3 md:h-[calc(100vh-1.5rem)] md:overflow-auto">
        <p className="display px-2 text-2xl">{settings.storeName}</p>
        <p className="muted px-2 text-xs">{settings.storeType}</p>
        <label className="mt-3 block md:hidden">
          <select className="field" value={tab} onChange={(e) => setTab(e.target.value as (typeof TABS)[number])}>
            {TABS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <nav className="mt-3 hidden flex-col gap-1 md:flex">
          {TABS.map((t) => (
            <button key={t} className={tab === t ? "chip chip-on text-left" : "rounded-full px-3 py-2 text-left text-sm"} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </nav>
      </aside>
      <section className="p-4 md:p-8">
        {syncError && <p className="mb-4 rounded-2xl bg-blush px-4 py-3 text-sm text-ink">{syncError}</p>}
        {tab === "Desk" && <Desk />}
        {tab === "Products" && <Products />}
        {tab === "Categories" && <Categories />}
        {tab === "Orders" && <Orders />}
        {tab === "Customers" && <Customers />}
        {tab === "Coupons" && <Coupons />}
        {tab === "Promotions" && <Promos />}
        {tab === "Payments" && <Payments />}
        {tab === "Shipping" && <Shipping />}
        {tab === "Reviews" && <Reviews />}
        {tab === "Returns" && <Returns />}
        {tab === "Care" && <Care />}
        {tab === "Email" && <Email />}
        {tab === "Inventory" && <Inventory />}
        {tab === "Hero" && <Hero />}
        {tab === "Logo" && <LogoPane />}
        {tab === "Themes" && <Themes />}
        {tab === "Settings" && <SettingsPane />}
        {tab === "Data" && <DataPane />}
      </section>
    </div>
  );
}

function Desk() {
  const orders = useStore((s) => s.orders);
  const products = useStore((s) => s.products);
  const tickets = useStore((s) => s.tickets);
  const currency = useStore((s) => s.settings.currency);
  const logout = useStore((s) => s.logoutAdmin);
  const revenue = orders.reduce((s, o) => s + o.totalAmount, 0);
  const low = products.filter((p) => p.stock <= p.lowStock);
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="display text-5xl">Live desk</h1>
        <button className="btn btn-ghost" onClick={logout}>Sign out</button>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat k="Orders" v={String(orders.length)} />
        <Stat k="Taken" v={money(revenue, currency)} />
        <Stat k="Low stock" v={String(low.length)} />
        <Stat k="Open care" v={String(tickets.filter((t) => t.status === "Open").length)} />
      </div>
      <h2 className="display mt-8 text-3xl">Latest orders</h2>
      <ul className="mt-3 grid gap-2">
        {orders.slice(0, 6).map((o) => (
          <li key={o.orderId} className="glass flex flex-wrap justify-between gap-2 rounded-2xl px-4 py-3 text-sm">
            <span>{o.orderId} · {o.buyer.name}</span>
            <span>{o.shippingStatus} · {money(o.totalAmount, currency)}</span>
          </li>
        ))}
        {orders.length === 0 && <p className="muted">No orders yet.</p>}
      </ul>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="glass rounded-3xl p-4">
      <p className="muted text-sm">{k}</p>
      <p className="display text-3xl">{v}</p>
    </div>
  );
}

function emptyProduct(): Product {
  return {
    id: uid("p"),
    slug: "",
    title: "",
    subtitle: "",
    category: "",
    price: 0,
    sku: "",
    stock: 0,
    lowStock: 5,
    features: [],
    description: "",
    instructions: "",
    image: "/media/hero.jpg",
    gallery: [],
    variants: [],
    visible: true,
    featured: false,
  };
}

function Products() {
  const products = useStore((s) => s.products);
  const categories = useStore((s) => s.categories);
  const currency = useStore((s) => s.settings.currency);
  const save = useStore((s) => s.saveProduct);
  const remove = useStore((s) => s.deleteProduct);
  const dup = useStore((s) => s.duplicateProduct);
  const move = useStore((s) => s.moveProduct);
  const quick = useStore((s) => s.quickProduct);
  const imp = useStore((s) => s.importProducts);
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<Product | null>(null);
  const [csv, setCsv] = useState("");
  const [report, setReport] = useState("");
  const rows = products.filter((p) => `${p.title} ${p.sku}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-5xl">Products</h1>
        <button className="btn btn-rose" onClick={() => setEdit({ ...emptyProduct(), category: categories[0]?.slug || "" })}>New piece</button>
      </div>
      <input className="field mt-4 max-w-sm" placeholder="Search title or SKU" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="mt-4 overflow-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="muted">
            <tr>
              <th className="py-2">Piece</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Visible</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-line">
                <td className="py-3">
                  <p className="font-medium">{p.title}</p>
                  <p className="muted">{p.sku}</p>
                </td>
                <td>
                  <input
                    className="field w-28 py-2"
                    defaultValue={p.price}
                    onBlur={(e) => quick(p.id, { price: Number(e.target.value) || 0 })}
                  />
                </td>
                <td>
                  <input
                    className="field w-20 py-2"
                    defaultValue={p.stock}
                    onBlur={(e) => quick(p.id, { stock: Number(e.target.value) || 0 })}
                  />
                </td>
                <td>
                  <button className="chip" onClick={() => quick(p.id, { visible: !p.visible })}>{p.visible ? "Shown" : "Hidden"}</button>
                </td>
                <td className="space-x-2 text-right">
                  <button className="chip" onClick={() => setEdit(p)}>Edit</button>
                  <button className="chip" onClick={() => move(p.id, -1)}>Up</button>
                  <button className="chip" onClick={() => move(p.id, 1)}>Down</button>
                  <button className="chip" onClick={() => dup(p.id)}>Copy</button>
                  <button className="chip" onClick={() => remove(p.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="glass mt-6 rounded-3xl p-4">
        <p className="font-medium">Import CSV</p>
        <p className="muted text-sm">Header: title,sku,category,price,stock,description,image. Same SKU updates that piece. Up to the rows you paste.</p>
        <textarea className="field mt-2" placeholder="title,sku,category,price,stock,description,image" value={csv} onChange={(e) => setCsv(e.target.value)} />
        <button
          className="btn btn-ink mt-2"
          onClick={() => {
            const lines = csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
            if (lines.length < 2) {
              setReport("Add a header and at least one row.");
              return;
            }
            const head = lines[0].split(",").map((h) => h.trim().toLowerCase());
            const parsed = lines.slice(1).map((line) => {
              const cols = line.split(",");
              const rec: Record<string, string> = {};
              head.forEach((h, i) => {
                rec[h] = (cols[i] || "").trim();
              });
              return {
                title: rec.title,
                sku: rec.sku,
                category: rec.category,
                price: Number(rec.price || 0),
                stock: Number(rec.stock || 0),
                description: rec.description,
                image: rec.image,
              };
            });
            const res = imp(parsed);
            setReport(`Added ${res.added}, updated ${res.updated}.`);
          }}
        >
          Import
        </button>
        {report && <p className="mt-2 text-sm">{report}</p>}
      </div>
      <p className="muted mt-2 text-xs">Quick price and stock save when you leave the field. Currency sample {money(1000, currency)}.</p>
      {edit && (
        <Editor
          product={edit}
          categories={categories.map((c) => c.slug)}
          onClose={() => setEdit(null)}
          onSave={(p) => {
            const slug = p.slug || slugify(p.title);
            save({ ...p, slug, sku: p.sku || slug.toUpperCase() });
            setEdit(null);
          }}
        />
      )}
    </div>
  );
}

function Editor({
  product,
  categories,
  onClose,
  onSave,
}: {
  product: Product;
  categories: string[];
  onClose: () => void;
  onSave: (p: Product) => void;
}) {
  const [p, setP] = useState(product);
  useScrollLock(true);
  const [variantText, setVariantText] = useState(
    product.variants.map((g) => `${g.name}: ${g.values.map((v) => (v.priceDelta ? `${v.label}+${v.priceDelta}` : v.label)).join("|")}`).join("\n"),
  );
  return (
    <div className="veil fixed inset-0 z-[80] grid place-items-center p-4" style={{ backdropFilter: "blur(32px)", WebkitBackdropFilter: "blur(32px)" }} onClick={onClose}>
      <form
        className="glass max-h-[90vh] w-full max-w-xl overflow-auto rounded-[1.75rem] p-5"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          const variants = variantText
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean)
            .map((line) => {
              const [name, rest] = line.split(":");
              const values = (rest || "").split("|").map((bit) => {
                const [label, delta] = bit.split("+");
                return { label: label.trim(), priceDelta: Number(delta || 0) };
              }).filter((v) => v.label);
              return { id: slugify(name || "opt"), name: (name || "Option").trim(), values };
            });
          onSave({
            ...p,
            features: p.features.filter(Boolean),
            variants,
            gallery: p.gallery.filter(Boolean),
          });
        }}
      >
        <h2 className="display text-3xl">{product.title ? "Edit" : "New piece"}</h2>
        <div className="mt-3 grid gap-2">
          <input className="field" placeholder="Title" value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} required />
          <input className="field" placeholder="Subtitle" value={p.subtitle} onChange={(e) => setP({ ...p, subtitle: e.target.value })} />
          <input className="field" placeholder="SKU" value={p.sku} onChange={(e) => setP({ ...p, sku: e.target.value })} />
          <input className="field" placeholder="Slug" value={p.slug} onChange={(e) => setP({ ...p, slug: e.target.value })} />
          <select className="field" value={p.category} onChange={(e) => setP({ ...p, category: e.target.value })}>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input className="field" type="number" placeholder="Price" value={p.price} onChange={(e) => setP({ ...p, price: Number(e.target.value) })} />
            <input className="field" type="number" placeholder="Compare" value={p.originalPrice || ""} onChange={(e) => setP({ ...p, originalPrice: Number(e.target.value) || undefined })} />
            <input className="field" type="number" placeholder="Stock" value={p.stock} onChange={(e) => setP({ ...p, stock: Number(e.target.value) })} />
            <input className="field" placeholder="Badge" value={p.badge || ""} onChange={(e) => setP({ ...p, badge: e.target.value })} />
          </div>
          <p className="text-xs text-muted">Square photo, 1000 × 1000 px. Paste a direct picture link. The address must open the photo itself.</p>
          <input className="field" placeholder="https://…" value={p.image} onChange={(e) => setP({ ...p, image: e.target.value.trim() })} />
          {p.image && (
            <img src={p.image} alt="" referrerPolicy="no-referrer" className="h-28 w-28 rounded-2xl object-cover" />
          )}
          <textarea className="field" placeholder="Description" value={p.description} onChange={(e) => setP({ ...p, description: e.target.value })} />
          <textarea className="field" placeholder="How to use" value={p.instructions} onChange={(e) => setP({ ...p, instructions: e.target.value })} />
          <textarea className="field" placeholder="Features, one per line" value={p.features.join("\n")} onChange={(e) => setP({ ...p, features: e.target.value.split("\n") })} />
          <textarea className="field" placeholder={"Options, one group per line\nSize: 30 ml|50 ml+1800"} value={variantText} onChange={(e) => setVariantText(e.target.value)} />
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={p.visible} onChange={(e) => setP({ ...p, visible: e.target.checked })} /> Visible</label>
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={p.featured} onChange={(e) => setP({ ...p, featured: e.target.checked })} /> Featured</label>
        </div>
        <div className="mt-4 flex gap-2">
          <button className="btn btn-rose">Save</button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>
      </form>
    </div>
  );
}

function Categories() {
  const categories = useStore((s) => s.categories);
  const type = useStore((s) => s.settings.storeType);
  const save = useStore((s) => s.saveCategory);
  const remove = useStore((s) => s.deleteCategory);
  const move = useStore((s) => s.moveCategory);
  const addIdeas = useStore((s) => s.addIdeas);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  return (
    <div>
      <h1 className="display text-5xl">Categories</h1>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          save({ id: uid("cat"), name: name.trim(), slug: slugify(name), visible: true });
          setName("");
        }}
      >
        <input className="field" placeholder="New category" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn btn-rose">Add</button>
      </form>
      <button
        className="btn btn-ghost mt-3"
        onClick={() => setMsg(`Added ${addIdeas(CATEGORY_IDEAS[type] || CATEGORY_IDEAS.General)} ideas for ${type}.`)}
      >
        Category ideas for {type}
      </button>
      {msg && <p className="mt-2 text-sm">{msg}</p>}
      <ul className="mt-4 grid gap-2">
        {categories.map((c) => (
          <li key={c.id} className="glass flex flex-wrap items-center gap-2 rounded-2xl p-3">
            <input className="field max-w-xs" value={c.name} onChange={(e) => save({ ...c, name: e.target.value, slug: slugify(e.target.value) })} />
            <span className="muted text-sm">{c.slug}</span>
            <button className="chip" onClick={() => save({ ...c, visible: !c.visible })}>{c.visible ? "Shown" : "Hidden"}</button>
            <button className="chip" onClick={() => move(c.id, -1)}>Up</button>
            <button className="chip" onClick={() => move(c.id, 1)}>Down</button>
            <button className="chip" onClick={() => remove(c.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Orders() {
  const orders = useStore((s) => s.orders);
  const update = useStore((s) => s.updateOrder);
  const currency = useStore((s) => s.settings.currency);
  return (
    <div>
      <h1 className="display text-5xl">Orders</h1>
      <ul className="mt-4 grid gap-3">
        {orders.map((o) => (
          <li key={o.orderId} className="glass rounded-[1.5rem] p-4 text-sm">
            <p className="font-medium">{o.orderId} · {o.buyer.name} · {o.buyer.phone}</p>
            <p className="muted">{o.buyer.email} · {o.buyer.city} · {o.buyer.address}</p>
            <p className="mt-1">{o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</p>
            <p className="mt-1">{money(o.totalAmount, currency)} · {o.paymentMethod} · {o.couponCode}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <select className="field w-auto" value={o.shippingStatus} onChange={(e) => update(o.orderId, { shippingStatus: e.target.value as typeof o.shippingStatus })}>
                {ORDER_STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <select className="field w-auto" value={o.paymentStatus} onChange={(e) => update(o.orderId, { paymentStatus: e.target.value as typeof o.paymentStatus })}>
                {["Unpaid", "Pending", "Paid"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <input className="field w-40" placeholder="Tracking id" defaultValue={o.trackingId} onBlur={(e) => update(o.orderId, { trackingId: e.target.value })} />
            </div>
          </li>
        ))}
        {orders.length === 0 && <p className="muted">No orders yet.</p>}
      </ul>
    </div>
  );
}

function Customers() {
  const customers = useStore((s) => s.customers);
  const orders = useStore((s) => s.orders);
  const currency = useStore((s) => s.settings.currency);
  const rows = useMemo(() => {
    const map = new Map<string, { name: string; email: string; phone: string; spent: number; count: number; marketing: boolean }>();
    for (const c of customers) map.set(c.email, { name: c.name, email: c.email, phone: c.phone, spent: 0, count: 0, marketing: c.marketing });
    for (const o of orders) {
      const email = o.buyer.email.toLowerCase();
      const row = map.get(email) || { name: o.buyer.name, email, phone: o.buyer.phone, spent: 0, count: 0, marketing: false };
      row.spent += o.totalAmount;
      row.count += 1;
      map.set(email, row);
    }
    return [...map.values()];
  }, [customers, orders]);
  return (
    <div>
      <h1 className="display text-5xl">Customers</h1>
      <ul className="mt-4 grid gap-2">
        {rows.map((r) => (
          <li key={r.email} className="glass flex flex-wrap justify-between gap-2 rounded-2xl px-4 py-3 text-sm">
            <span>{r.name} · {r.email} · {r.phone}</span>
            <span>{r.count} orders · {money(r.spent, currency)} {r.marketing ? "· opted in" : ""}</span>
          </li>
        ))}
        {rows.length === 0 && <p className="muted">No customers yet.</p>}
      </ul>
    </div>
  );
}

function Coupons() {
  const coupons = useStore((s) => s.coupons);
  const save = useStore((s) => s.saveCoupon);
  const remove = useStore((s) => s.deleteCoupon);
  const [c, setC] = useState<Coupon>({
    code: "",
    discountType: "percentage",
    discountValue: 10,
    minOrderValue: 0,
    expiresAt: "",
    usageLimit: 0,
    timesUsed: 0,
    active: true,
  });
  return (
    <div>
      <h1 className="display text-5xl">Coupons</h1>
      <form
        className="mt-4 grid gap-2 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          save(c);
          setC({ ...c, code: "" });
        }}
      >
        <input className="field" placeholder="CODE" value={c.code} onChange={(e) => setC({ ...c, code: e.target.value.toUpperCase() })} required />
        <select className="field" value={c.discountType} onChange={(e) => setC({ ...c, discountType: e.target.value as Coupon["discountType"] })}>
          <option value="percentage">Percent</option>
          <option value="fixed">Fixed amount</option>
        </select>
        <input className="field" type="number" placeholder="Value" value={c.discountValue} onChange={(e) => setC({ ...c, discountValue: Number(e.target.value) })} />
        <input className="field" type="number" placeholder="Minimum order" value={c.minOrderValue} onChange={(e) => setC({ ...c, minOrderValue: Number(e.target.value) })} />
        <input className="field" type="number" placeholder="Usage limit (0 = none)" value={c.usageLimit} onChange={(e) => setC({ ...c, usageLimit: Number(e.target.value) })} />
        <button className="btn btn-rose">Save coupon</button>
      </form>
      <ul className="mt-4 grid gap-2">
        {coupons.map((row) => (
          <li key={row.code} className="glass flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm">
            <span>{row.code} · {row.discountType === "percentage" ? `${row.discountValue}%` : row.discountValue} · used {row.timesUsed}/{row.usageLimit || "∞"}</span>
            <span className="flex gap-2">
              <button className="chip" onClick={() => save({ ...row, active: !row.active })}>{row.active ? "On" : "Off"}</button>
              <button className="chip" onClick={() => remove(row.code)}>Delete</button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Promos() {
  const promo = useStore((s) => s.settings.promo);
  const patch = useStore((s) => s.patchPromo);
  return (
    <div className="grid max-w-xl gap-3">
      <h1 className="display text-5xl">Promotions</h1>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={promo.active} onChange={(e) => patch({ active: e.target.checked })} /> Show the banner</label>
      <input className="field" value={promo.headline} onChange={(e) => patch({ headline: e.target.value })} />
      <textarea className="field" value={promo.text} onChange={(e) => patch({ text: e.target.value })} />
      <input className="field" value={promo.code} onChange={(e) => patch({ code: e.target.value.toUpperCase() })} />
      <input className="field" value={promo.cta} onChange={(e) => patch({ cta: e.target.value })} />
      <label className="text-sm">Countdown end
        <input className="field mt-1" type="datetime-local" value={promo.endsAt ? promo.endsAt.slice(0, 16) : ""} onChange={(e) => patch({ endsAt: e.target.value ? new Date(e.target.value).toISOString() : "" })} />
      </label>
    </div>
  );
}

function Payments() {
  const p = useStore((s) => s.settings.payments);
  const seo = useStore((s) => s.settings);
  const patch = useStore((s) => s.patchPayments);
  const set = useStore((s) => s.patchSettings);
  const wa = useStore((s) => s.settings);
  return (
    <div className="grid max-w-xl gap-3">
      <h1 className="display text-5xl">Payments & WhatsApp</h1>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={p.cod} onChange={(e) => patch({ cod: e.target.checked })} /> Cash on delivery</label>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={p.advance} onChange={(e) => patch({ advance: e.target.checked })} /> Advance payment</label>
      <input className="field" type="number" value={p.advanceDiscountPercent} onChange={(e) => patch({ advanceDiscountPercent: Number(e.target.value) })} />
      <input className="field" placeholder="Guide title" value={p.guideTitle} onChange={(e) => patch({ guideTitle: e.target.value })} />
      <textarea className="field" value={p.guide} onChange={(e) => patch({ guide: e.target.value })} />
      <input className="field" placeholder="JazzCash name" value={p.jazzcashName} onChange={(e) => patch({ jazzcashName: e.target.value })} />
      <input className="field" placeholder="JazzCash number" value={p.jazzcashNumber} onChange={(e) => patch({ jazzcashNumber: e.target.value })} />
      <input className="field" placeholder="Easypaisa name" value={p.easypaisaName} onChange={(e) => patch({ easypaisaName: e.target.value })} />
      <input className="field" placeholder="Easypaisa number" value={p.easypaisaNumber} onChange={(e) => patch({ easypaisaNumber: e.target.value })} />
      <input className="field" placeholder="Bank" value={p.bankName} onChange={(e) => patch({ bankName: e.target.value })} />
      <input className="field" placeholder="Account title" value={p.bankTitle} onChange={(e) => patch({ bankTitle: e.target.value })} />
      <input className="field" placeholder="IBAN" value={p.bankIban} onChange={(e) => patch({ bankIban: e.target.value })} />
      <input className="field" placeholder="WhatsApp number" value={wa.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} />
      <textarea className="field" value={wa.whatsappPrefill} onChange={(e) => set({ whatsappPrefill: e.target.value })} />
      <h2 className="display pt-4 text-3xl">SEO</h2>
      <input className="field" value={seo.seoTitle} onChange={(e) => set({ seoTitle: e.target.value })} />
      <textarea className="field" value={seo.seoDescription} onChange={(e) => set({ seoDescription: e.target.value })} />
    </div>
  );
}

function Shipping() {
  const s = useStore((s) => s.settings.shipping);
  const patch = useStore((s) => s.patchShipping);
  return (
    <div className="grid max-w-xl gap-3">
      <h1 className="display text-5xl">Shipping</h1>
      <input className="field" type="number" value={s.standardFee} onChange={(e) => patch({ standardFee: Number(e.target.value) })} />
      <input className="field" type="number" value={s.expressFee} onChange={(e) => patch({ expressFee: Number(e.target.value) })} />
      <input className="field" type="number" value={s.freeOver} onChange={(e) => patch({ freeOver: Number(e.target.value) })} />
      <input className="field" value={s.days} onChange={(e) => patch({ days: e.target.value })} />
      {s.cities.map((c, i) => (
        <div key={c.city} className="flex gap-2">
          <input className="field" value={c.city} onChange={(e) => {
            const cities = s.cities.map((row, idx) => (idx === i ? { ...row, city: e.target.value } : row));
            patch({ cities });
          }} />
          <input className="field w-28" type="number" value={c.fee} onChange={(e) => {
            const cities = s.cities.map((row, idx) => (idx === i ? { ...row, fee: Number(e.target.value) } : row));
            patch({ cities });
          }} />
          <button className="chip" onClick={() => patch({ cities: s.cities.map((row, idx) => (idx === i ? { ...row, enabled: !row.enabled } : row)) })}>
            {c.enabled ? "On" : "Off"}
          </button>
        </div>
      ))}
      <button className="btn btn-ghost" onClick={() => patch({ cities: [...s.cities, { city: "New city", fee: s.standardFee, enabled: true }] })}>Add city</button>
    </div>
  );
}

function Reviews() {
  const reviews = useStore((s) => s.reviews);
  const products = useStore((s) => s.products);
  const mod = useStore((s) => s.moderateReview);
  const remove = useStore((s) => s.deleteReview);
  return (
    <div>
      <h1 className="display text-5xl">Reviews</h1>
      <ul className="mt-4 grid gap-2">
        {reviews.map((r) => (
          <li key={r.id} className="glass rounded-2xl p-4 text-sm">
            <p className="font-medium">{products.find((p) => p.id === r.productId)?.title || r.productId} · {r.rating}/5</p>
            <p>{r.comment}</p>
            <p className="muted">{r.name}</p>
            <div className="mt-2 flex gap-2">
              <button className="chip" onClick={() => mod(r.id, { approved: !r.approved })}>{r.approved ? "Approved" : "Hidden"}</button>
              <button className="chip" onClick={() => mod(r.id, { featured: !r.featured })}>{r.featured ? "Featured" : "Feature"}</button>
              <button className="chip" onClick={() => remove(r.id)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Returns() {
  const rows = useStore((s) => s.returns);
  const update = useStore((s) => s.updateReturn);
  return (
    <div>
      <h1 className="display text-5xl">Returns</h1>
      <ul className="mt-4 grid gap-2">
        {rows.map((r) => (
          <li key={r.id} className="glass rounded-2xl p-4 text-sm">
            <p>{r.orderId} · {r.productTitle} × {r.quantity}</p>
            <p className="muted">{r.name} · {r.reason}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <select className="field w-auto" value={r.returnStatus} onChange={(e) => update(r.id, { returnStatus: e.target.value as typeof r.returnStatus })}>
                {["Requested", "Approved", "In Transit", "Inspected", "Refunded", "Rejected"].map((s) => <option key={s}>{s}</option>)}
              </select>
              <select className="field w-auto" value={r.refundStatus} onChange={(e) => update(r.id, { refundStatus: e.target.value as typeof r.refundStatus })}>
                {["Pending", "Processed", "Cancelled"].map((s) => <option key={s}>{s}</option>)}
              </select>
              <input className="field w-32" type="number" placeholder="Refund" defaultValue={r.refundAmount} onBlur={(e) => update(r.id, { refundAmount: Number(e.target.value) })} />
            </div>
          </li>
        ))}
        {rows.length === 0 && <p className="muted">No returns.</p>}
      </ul>
    </div>
  );
}

function Care() {
  const tickets = useStore((s) => s.tickets);
  const update = useStore((s) => s.updateTicket);
  const notes = useStore((s) => s.notes);
  const removeNote = useStore((s) => s.deleteNote);
  return (
    <div className="grid gap-8">
      <div>
        <h1 className="display text-5xl">Care</h1>
        <ul className="mt-4 grid gap-2">
          {tickets.map((t) => (
            <li key={t.id} className="glass rounded-2xl p-4 text-sm">
              <p className="font-medium">{t.topic} · {t.name}</p>
              <p>{t.message}</p>
              <p className="muted">{t.email}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <select className="field w-auto" value={t.status} onChange={(e) => update(t.id, { status: e.target.value as typeof t.status })}>
                  {["Open", "Answered", "Closed"].map((s) => <option key={s}>{s}</option>)}
                </select>
                <input className="field" placeholder="Reply note" defaultValue={t.adminNote} onBlur={(e) => update(t.id, { adminNote: e.target.value })} />
              </div>
            </li>
          ))}
          {tickets.length === 0 && <p className="muted">No messages.</p>}
        </ul>
      </div>
      <div>
        <h2 className="display text-3xl">Journal notes</h2>
        <ul className="mt-3 grid gap-2">
          {notes.map((n) => (
            <li key={n.id} className="flex items-start justify-between gap-3 text-sm">
              <span>{n.section}: {n.comment}</span>
              <button className="chip" onClick={() => removeNote(n.id)}>Remove</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Email() {
  const s = useStore((s) => s.settings);
  const patch = useStore((s) => s.patchSettings);
  const allCustomers = useStore((s) => s.customers);
  const customers = allCustomers.filter((c) => c.marketing);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid max-w-xl gap-3">
      <h1 className="display text-5xl">Email</h1>
      <p className="muted text-sm">Letters use the store name, the logo, and the products. On Vercel add RESEND_API_KEY and RESEND_FROM, then redeploy. RESEND_FROM is your verified sender, for example orders@yourdomain.com, after the domain is verified in Resend.</p>
      <h2 className="display pt-2 text-3xl">Poster</h2>
      <p className="text-xs text-muted">JPG or PNG, 1200 × 600. Direct https link. It sits at the top of every customer email.</p>
      <input className="field" placeholder="https://…" value={s.emailPoster || ""} onChange={(e) => patch({ emailPoster: e.target.value.trim() })} />
      {s.emailPoster ? <img src={s.emailPoster} alt="" referrerPolicy="no-referrer" className="w-full rounded-2xl object-cover" /> : null}
      <p className="text-sm">{customers.length} opted in.</p>
      <input className="field" placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
      <textarea className="field" placeholder="Letter" value={body} onChange={(e) => setBody(e.target.value)} />
      <button
        className="btn btn-ink"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          setMsg("");
          void sendCampaign({ data: { subject, body } }).then((res) => {
            setMsg(res.ok ? `Sent to ${customers.length}.` : res.message);
            if (res.ok) {
              setSubject("");
              setBody("");
            }
            setBusy(false);
          });
        }}
      >
        {busy ? "Sending" : "Send"}
      </button>
      {msg && <p className="text-sm">{msg}</p>}
    </div>
  );
}

function Inventory() {
  const products = useStore((s) => s.products);
  const quick = useStore((s) => s.quickProduct);
  return (
    <div>
      <h1 className="display text-5xl">Inventory</h1>
      <ul className="mt-4 grid gap-2">
        {products.map((p) => (
          <li key={p.id} className="glass flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm">
            <span>{p.title} · {p.sku}</span>
            <span className={p.stock <= p.lowStock ? "text-rose-deep" : ""}>
              {p.stock <= 0 ? "Out" : p.stock <= p.lowStock ? "Low" : "In stock"} · {p.stock}
            </span>
            <input className="field w-24" type="number" defaultValue={p.stock} onBlur={(e) => quick(p.id, { stock: Number(e.target.value) || 0 })} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Hero() {
  const hero = useStore((s) => s.hero);
  const setHero = useStore((s) => s.setHero);
  const update = (i: number, patch: Partial<HeroSlide>) => setHero(hero.map((h, idx) => (idx === i ? { ...h, ...patch } : h)));
  return (
    <div className="grid max-w-xl gap-4">
      <h1 className="display text-5xl">Hero</h1>
      <p className="muted text-sm">Two pictures. Web is 1440 × 480. Mobile is 1080 × 900. Paste a direct https link and the preview shows under the field. The shop uses that picture, it does not cover it.</p>
      {hero.map((h, i) => (
        <div key={h.id} className="glass grid gap-2 rounded-3xl p-4">
          <input className="field" value={h.tag} onChange={(e) => update(i, { tag: e.target.value })} />
          <input className="field" value={h.title} onChange={(e) => update(i, { title: e.target.value })} />
          <input className="field" value={h.accent} onChange={(e) => update(i, { accent: e.target.value })} />
          <textarea className="field" value={h.desc} onChange={(e) => update(i, { desc: e.target.value })} />
          <input className="field" value={h.cta} onChange={(e) => update(i, { cta: e.target.value })} />
          <input className="field" value={h.href} onChange={(e) => update(i, { href: e.target.value })} />
          <p className="text-xs text-muted">Web picture, 1440 × 480 px. Direct https link only.</p>
          <input className="field" placeholder="https://…" value={h.image} onChange={(e) => update(i, { image: e.target.value.trim() })} />
          {h.image && <img src={h.image} alt="" referrerPolicy="no-referrer" className="h-24 w-full rounded-2xl object-cover" />}
          <p className="text-xs text-muted">Mobile picture, 1080 × 900 px. Leave empty to reuse the web picture.</p>
          <input className="field" placeholder="https://…" value={h.mobileImage || ""} onChange={(e) => update(i, { mobileImage: e.target.value.trim() })} />
          {h.mobileImage && <img src={h.mobileImage} alt="" referrerPolicy="no-referrer" className="h-28 w-24 rounded-2xl object-cover" />}
          <button className="chip" onClick={() => update(i, { enabled: !h.enabled })}>{h.enabled ? "On" : "Off"}</button>
        </div>
      ))}
      <button
        className="btn btn-ghost"
        onClick={() =>
          setHero([
            ...hero,
            { id: uid("slide"), tag: "New", title: "Title", accent: "accent", desc: "", cta: "Shop", href: "/shop", image: "", mobileImage: "", enabled: true },
          ])
        }
      >
        Add slide
      </button>
    </div>
  );
}

function Themes() {
  const theme = useStore((s) => s.settings.theme || "lumina");
  const show = useStore((s) => s.settings.showWhatsapp !== false);
  const patch = useStore((s) => s.patchSettings);
  return (
    <div>
      <h1 className="display text-4xl md:text-5xl">Themes</h1>
      <p className="muted mt-2 text-sm">Pick a look. The shop changes at once. Customers never see this page.</p>
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
        {THEMES.map((item) => (
          <button
            key={item.id}
            className={theme === item.id ? "glass rounded-3xl p-3 text-left ring-2 ring-rose" : "glass rounded-3xl p-3 text-left"}
            onClick={() => patch({ theme: item.id })}
          >
            <span className={`swatch swatch-${item.id} block`} />
            <span className="mt-2 block font-medium">{item.name}</span>
            <span className="muted block text-xs">{item.note}</span>
          </button>
        ))}
      </div>
      <label className="mt-6 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={show} onChange={(e) => patch({ showWhatsapp: e.target.checked })} />
        Show the WhatsApp button on the shop
      </label>
    </div>
  );
}

function LogoPane() {
  const s = useStore((s) => s.settings);
  const patch = useStore((s) => s.patchSettings);
  return (
    <div className="grid max-w-xl gap-3">
      <h1 className="display text-5xl">Logo</h1>
      <p className="muted text-sm">PNG, 512 × 512 px, clear background. Paste a direct https link. It shows in the empty bag, and the cart icon stays.</p>
      <input className="field" placeholder="https://…" value={s.logo || ""} onChange={(e) => patch({ logo: e.target.value.trim() })} />
      {s.logo ? (
        <img src={s.logo} alt="" referrerPolicy="no-referrer" className="h-24 w-24 object-contain" />
      ) : (
        <p className="muted text-sm">No logo yet.</p>
      )}
    </div>
  );
}

function SettingsPane() {
  const s = useStore((s) => s.settings);
  const patch = useStore((s) => s.patchSettings);
  const cms = useStore((s) => s.patchCms);
  const maint = useStore((s) => s.patchMaintenance);
  return (
    <div className="grid max-w-xl gap-3">
      <h1 className="display text-4xl md:text-5xl">Settings</h1>
      <p className="muted text-sm">Name, type, currency, and the closed-shop screen. The store logo is under Logo. Theme lives under Themes. The shop has no link to this page.</p>
      <input className="field" value={s.storeName} onChange={(e) => patch({ storeName: e.target.value })} />
      <select className="field" value={s.storeType} onChange={(e) => patch({ storeType: e.target.value })}>
        {STORE_TYPES.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
      <input className="field" value={s.tagline} onChange={(e) => patch({ tagline: e.target.value })} />
      <input className="field" value={s.heroKicker} onChange={(e) => patch({ heroKicker: e.target.value })} />
      <input className="field" value={s.currency} onChange={(e) => patch({ currency: e.target.value })} />
      <input className="field" value={s.announcement} onChange={(e) => patch({ announcement: e.target.value })} />
      <input className="field" value={s.cms.title} onChange={(e) => cms({ title: e.target.value })} />
      <textarea className="field" value={s.cms.body} onChange={(e) => cms({ body: e.target.value })} />
      <input className="field" value={s.cms.stat1} onChange={(e) => cms({ stat1: e.target.value })} />
      <input className="field" value={s.cms.stat2} onChange={(e) => cms({ stat2: e.target.value })} />
      <h2 className="display pt-2 text-3xl">Maintenance</h2>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={s.maintenance.enabled} onChange={(e) => maint({ enabled: e.target.checked })} /> Close the shop</label>
      <input className="field" value={s.maintenance.headline} onChange={(e) => maint({ headline: e.target.value })} />
      <textarea className="field" value={s.maintenance.message} onChange={(e) => maint({ message: e.target.value })} />
      <input className="field" placeholder="Back by" value={s.maintenance.until} onChange={(e) => maint({ until: e.target.value })} />
      <p className="text-sm">The desk opens only with ADMIN_EMAIL and ADMIN_PASSWORD from Vercel. There is no demo password. Changing those two values is done in Vercel, then redeploy.</p>
    </div>
  );
}

function DataPane() {
  const snap = useStore();
  const replace = useStore((s) => s.replaceAll);
  const [msg, setMsg] = useState("");
  return (
    <div className="max-w-xl">
      <h1 className="display text-5xl">Data</h1>
      <p className="muted mt-2 text-sm">Export or replace the whole shop in the database: products, orders, and settings.</p>
      <button
        className="btn btn-rose mt-4"
        onClick={() => {
          const blob = new Blob(
            [
              JSON.stringify(
                {
                  settings: snap.settings,
                  categories: snap.categories,
                  products: snap.products,
                  orders: snap.orders,
                  customers: snap.customers,
                  coupons: snap.coupons,
                  reviews: snap.reviews,
                  tickets: snap.tickets,
                  returns: snap.returns,
                  notes: snap.notes,
                  hero: snap.hero,
                  drafts: snap.drafts,
                },
                null,
                2,
              ),
            ],
            { type: "application/json" },
          );
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "lumina-store.json";
          a.click();
        }}
      >
        Download JSON
      </button>
      <input
        className="mt-4 block text-sm"
        type="file"
        accept="application/json"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            const data = JSON.parse(await file.text());
            if (!data.settings || !Array.isArray(data.products)) throw new Error("missing");
            replace(data);
            setMsg("Imported.");
          } catch {
            setMsg("That file is not an atelier export.");
          }
        }}
      />
      {msg && <p className="mt-2 text-sm">{msg}</p>}
    </div>
  );
}
