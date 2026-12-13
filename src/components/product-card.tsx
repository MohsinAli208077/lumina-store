import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { money } from "@/lib/format";
import { ratingFor, useStore } from "@/lib/store";
import { openBag } from "@/components/frame";
import type { Product } from "@/lib/types";

export function ProductCard({ product }: { product: Product }) {
  const currency = useStore((s) => s.settings.currency);
  const reviews = useStore((s) => s.reviews);
  const wish = useStore((s) => s.wishlist.includes(product.id));
  const toggle = useStore((s) => s.toggleWish);
  const add = useStore((s) => s.addToCart);
  const { avg, count } = ratingFor(reviews, product.id);
  return (
    <article className="glass-shell card-hover relative flex h-full flex-col overflow-hidden rounded-3xl">
      <button
        className="absolute right-1 top-1 z-10 grid h-11 w-11 place-items-center rounded-full bg-foam/80"
        aria-label="Save"
        onClick={() => toggle(product.id)}
      >
        <Heart size={16} className={wish ? "fill-rose text-rose" : "text-ink"} />
      </button>
      <Link to="/product/$slug" params={{ slug: product.slug }} className="block">
        <div className="relative aspect-[4/5] overflow-hidden bg-blush md:aspect-square">
          <img src={product.image} alt={product.title} referrerPolicy="no-referrer" decoding="async" loading="lazy" className="h-full w-full object-cover" />
          {product.badge && (
            <span className="absolute left-2 top-2 rounded-full bg-foam/85 px-2 py-1 text-[10px] md:left-3 md:top-3 md:px-3 md:text-xs">
              {product.badge}
            </span>
          )}
        </div>
      </Link>
      <div className="glass flex flex-1 flex-col gap-1.5 p-2.5 md:gap-2 md:p-4">
        <h3 className="display text-base leading-tight md:text-2xl">{product.title}</h3>
        <p className="muted hidden text-sm md:block">{product.subtitle}</p>
        <p className="flex flex-wrap items-baseline gap-x-1 text-xs md:text-sm">
          {money(product.price, currency)}
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="muted ml-1 line-through">{money(product.originalPrice, currency)}</span>
          )}
        </p>
        {count > 0 && (
          <p className="muted text-[11px] md:text-xs">
            {avg.toFixed(1)} · {count}
          </p>
        )}
        <button
          className="btn btn-rose mt-auto w-full px-2 py-2 text-sm"
          onClick={() => {
            const err = add(product.id, product.variants[0] ? `${product.variants[0].name}: ${product.variants[0].values[0]?.label || ""}` : "", 1);
            if (!err) openBag();
          }}
        >
          Add
        </button>
      </div>
    </article>
  );
}
