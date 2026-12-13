import { createFileRoute, Link } from "@tanstack/react-router";
import { ProductCard } from "@/components/product-card";
import { useStore, visibleProducts } from "@/lib/store";

export const Route = createFileRoute("/category/$slug")({ component: CategoryPage });

function CategoryPage() {
  const { slug } = Route.useParams();
  const categories = useStore((s) => s.categories);
  const products = useStore((s) => s.products);
  const cat = categories.find((c) => c.slug === slug);
  const list = visibleProducts(products, categories).filter((p) => p.category === slug);
  return (
    <div className="mx-auto max-w-6xl px-3 pt-6 md:px-4 md:pt-8">
      <Link to="/shop" search={{ q: "" }} className="muted text-sm">
        All pieces
      </Link>
      <h1 className="display mt-2 text-5xl">{cat?.name || "Category"}</h1>
      {list.length === 0 ? (
        <p className="muted mt-8">This shelf is empty.</p>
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
