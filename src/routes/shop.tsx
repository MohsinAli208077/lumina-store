import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ProductCard } from "@/components/product-card";
import { useStore, visibleProducts } from "@/lib/store";

type Search = { q: string };

export const Route = createFileRoute("/shop")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    q: typeof search.q === "string" ? search.q : "",
  }),
  component: Shop,
});

function Shop() {
  const { q } = Route.useSearch();
  const products = useStore((s) => s.products);
  const categories = useStore((s) => s.categories);
  const name = useStore((s) => s.settings.storeName);
  const [sort, setSort] = useState("featured");
  const [cat, setCat] = useState("all");
  const list = useMemo(() => {
    let rows = visibleProducts(products, categories);
    if (cat !== "all") rows = rows.filter((p) => p.category === cat);
    if (q.trim()) {
      const needle = q.toLowerCase();
      rows = rows.filter((p) => `${p.title} ${p.subtitle} ${p.description} ${p.sku}`.toLowerCase().includes(needle));
    }
    if (sort === "price-asc") rows = [...rows].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") rows = [...rows].sort((a, b) => b.price - a.price);
    if (sort === "name") rows = [...rows].sort((a, b) => a.title.localeCompare(b.title));
    return rows;
  }, [products, categories, q, sort, cat]);
  return (
    <div className="mx-auto max-w-6xl px-3 pt-6 md:px-4 md:pt-8">
      <p className="text-xs tracking-[0.2em] uppercase text-rose-deep">{name}</p>
      <h1 className="display text-5xl">{q ? `Results for “${q}”` : "The shelf"}</h1>
      <div className="mt-5 flex flex-wrap gap-2">
        <button className={cat === "all" ? "chip chip-on" : "chip"} onClick={() => setCat("all")}>
          All
        </button>
        {categories
          .filter((c) => c.visible)
          .map((c) => (
            <button key={c.id} className={cat === c.slug ? "chip chip-on" : "chip"} onClick={() => setCat(c.slug)}>
              {c.name}
            </button>
          ))}
        <select className="field w-full md:ml-auto md:w-auto" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="featured">Featured</option>
          <option value="price-asc">Price, low</option>
          <option value="price-desc">Price, high</option>
          <option value="name">Name</option>
        </select>
      </div>
      {list.length === 0 ? (
        <p className="muted mt-10">Nothing matches. Try another word.</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-2.5 md:gap-4 lg:grid-cols-3">
          {list.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
