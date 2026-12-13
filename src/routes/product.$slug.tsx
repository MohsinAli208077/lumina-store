import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { useMemo, useState } from "react";
import { openBag } from "@/components/frame";
import { ProductCard } from "@/components/product-card";
import { money, variantKey } from "@/lib/format";
import { priceOf, ratingFor, useStore, visibleProducts } from "@/lib/store";

export const Route = createFileRoute("/product/$slug")({ component: ProductPage });

function ProductPage() {
  const { slug } = Route.useParams();
  const products = useStore((s) => s.products);
  const categories = useStore((s) => s.categories);
  const reviews = useStore((s) => s.reviews);
  const currency = useStore((s) => s.settings.currency);
  const add = useStore((s) => s.addToCart);
  const toggle = useStore((s) => s.toggleWish);
  const wish = useStore((s) => s.wishlist);
  const saveReview = useStore((s) => s.saveReview);
  const customers = useStore((s) => s.customers);
  const email = useStore((s) => s.customerEmail);
  const customer = customers.find((c) => c.email === email);
  const product = products.find((p) => p.slug === slug && p.visible);
  const [sel, setSel] = useState<Record<string, string>>({});
  const [qty, setQty] = useState(1);
  const [shot, setShot] = useState(0);
  const [note, setNote] = useState("");
  const [stars, setStars] = useState(5);
  const [name, setName] = useState(customer?.name || "");
  const [msg, setMsg] = useState("");
  const key = useMemo(() => {
    if (!product) return "";
    const filled: Record<string, string> = {};
    for (const group of product.variants) filled[group.name] = sel[group.name] || group.values[0]?.label || "";
    return variantKey(filled);
  }, [product, sel]);
  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 pt-16">
        <h1 className="display text-4xl">This piece is not on the shelf.</h1>
        <Link to="/shop" search={{ q: "" }} className="btn btn-rose mt-4">
          Back to shop
        </Link>
      </div>
    );
  }
  const gallery = product.gallery.length ? product.gallery : [product.image];
  const price = priceOf(product, key);
  const { avg, count } = ratingFor(reviews, product.id);
  const mine = reviews.filter((r) => r.productId === product.id && r.approved);
  const related = visibleProducts(products, categories).filter((p) => p.id !== product.id && p.category === product.category).slice(0, 3);
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <div className="grid items-start gap-6 md:grid-cols-2">
        <div>
          <div className="glass overflow-hidden rounded-[2rem]">
            <img src={gallery[shot] || product.image} alt={product.title} referrerPolicy="no-referrer" className="aspect-square w-full object-cover" />
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 flex gap-2">
              {gallery.map((src, i) => (
                <button key={src + i} onClick={() => setShot(i)} className="h-16 w-16 overflow-hidden rounded-2xl">
                  <img src={src} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="glass rounded-[2rem] p-6 md:p-8">
          {product.badge && <p className="text-xs tracking-[0.2em] uppercase text-rose-deep">{product.badge}</p>}
          <h1 className="display mt-2 text-5xl">{product.title}</h1>
          <p className="muted mt-1">{product.subtitle}</p>
          <p className="mt-4 text-lg">
            {money(price, currency)}
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="muted ml-2 text-base line-through">{money(product.originalPrice, currency)}</span>
            )}
          </p>
          {count > 0 && <p className="muted text-sm">{avg.toFixed(1)} from {count} notes</p>}
          <p className="mt-4">{product.description}</p>
          <ul className="mt-3 grid gap-1 text-sm">
            {product.features.map((f) => (
              <li key={f}>· {f}</li>
            ))}
          </ul>
          {product.variants.map((group) => (
            <div key={group.id} className="mt-4">
              <p className="mb-2 text-sm">{group.name}</p>
              <div className="flex flex-wrap gap-2">
                {group.values.map((v) => {
                  const on = (sel[group.name] || group.values[0]?.label) === v.label;
                  return (
                    <button key={v.label} className={on ? "chip chip-on" : "chip"} onClick={() => setSel({ ...sel, [group.name]: v.label })}>
                      {v.label}
                      {v.priceDelta ? ` +${money(v.priceDelta, currency)}` : ""}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <p className="muted mt-4 text-sm">{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"} · {product.sku}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="chip" onClick={() => setQty((q) => Math.max(1, q - 1))}>-</button>
            <span className="grid place-items-center px-2">{qty}</span>
            <button className="chip" onClick={() => setQty((q) => q + 1)}>+</button>
            <button
              className="btn btn-rose"
              disabled={product.stock < 1}
              onClick={() => {
                const err = add(product.id, key, qty);
                setMsg(err || "Added to the bag.");
                if (!err) openBag();
              }}
            >
              Add
            </button>
            <button className="btn btn-ghost" onClick={() => toggle(product.id)} aria-label="Save">
              <Heart size={16} className={wish.includes(product.id) ? "fill-rose text-rose" : ""} /> Save
            </button>
          </div>
          {msg && <p className="mt-3 text-sm">{msg}</p>}
          {product.instructions && (
            <div className="mt-6">
              <p className="text-sm font-medium">How to use</p>
              <p className="muted text-sm">{product.instructions}</p>
            </div>
          )}
        </div>
      </div>
      <section className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="glass rounded-[1.75rem] p-6">
          <h2 className="display text-3xl">Notes</h2>
          {mine.length === 0 && <p className="muted mt-3 text-sm">No public notes yet.</p>}
          <ul className="mt-3 grid gap-3">
            {mine.map((r) => (
              <li key={r.id}>
                <p className="text-sm">{r.comment}</p>
                <p className="muted text-xs">{r.name} · {r.rating}/5</p>
              </li>
            ))}
          </ul>
        </div>
        <form
          className="glass grid gap-3 rounded-[1.75rem] p-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || note.trim().length < 3) {
              setMsg("Add your name and a short note.");
              return;
            }
            saveReview({ productId: product.id, name: name.trim(), rating: stars, comment: note.trim() });
            setNote("");
            setMsg("Note sent. It appears after it is approved.");
          }}
        >
          <h2 className="display text-3xl">Leave a note</h2>
          <input className="field" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <select className="field" value={stars} onChange={(e) => setStars(Number(e.target.value))}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>{n} stars</option>
            ))}
          </select>
          <textarea className="field" placeholder="How did it feel?" value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn btn-ink">Send for review</button>
        </form>
      </section>
      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="display mb-4 text-4xl">With it</h2>
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
