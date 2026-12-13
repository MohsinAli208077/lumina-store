import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ProductCard } from "@/components/product-card";
import { useStore, visibleProducts } from "@/lib/store";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const settings = useStore((s) => s.settings);
  const heroAll = useStore((s) => s.hero);
  const hero = heroAll.filter((h) => h.enabled);
  const products = useStore((s) => s.products);
  const categories = useStore((s) => s.categories);
  const notes = useStore((s) => s.notes);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (hero.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % hero.length), 7000);
    return () => clearInterval(t);
  }, [hero.length]);
  const slide = hero[i] || hero[0];
  const featured = visibleProducts(products, categories).filter((p) => p.featured).slice(0, 3);
  const rest = visibleProducts(products, categories).filter((p) => !featured.includes(p)).slice(0, 3);
  const grid = featured.length ? featured : visibleProducts(products, categories).slice(0, 3);
  return (
    <div className="mx-auto max-w-6xl px-3 pt-4 md:px-4 md:pt-6">
      {settings.announcement && (
        <p className="glass mx-auto mb-4 max-w-full rounded-full px-4 py-2 text-center text-sm tracking-wide">{settings.announcement}</p>
      )}
      {slide && (
        <section className="glass rise relative min-h-[22rem] overflow-hidden rounded-[2rem] md:min-h-[32rem]">
          <img
            src={slide.mobileImage || slide.image}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover md:hidden"
          />
          <img
            src={slide.image}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 hidden h-full w-full object-cover md:block"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-pearl/95 via-pearl/75 to-pearl/10" />
          <div className="relative max-w-xl p-5 md:p-14">
            <p className="text-xs tracking-[0.22em] uppercase text-rose-deep">{slide.tag || settings.heroKicker}</p>
            <h1 className="display mt-2 text-5xl leading-[0.95] md:mt-3 md:text-7xl">
              {slide.title}
              <span className="block text-rose-deep">{slide.accent}</span>
            </h1>
            <p className="muted mt-4 max-w-sm text-lg">{slide.desc}</p>
            <a href={slide.href} className="btn btn-rose mt-6">
              {slide.cta}
            </a>
          </div>
        </section>
      )}
      {settings.promo.active && (
        <section className="glass mt-3 flex items-center gap-2 rounded-full px-3 py-2.5 md:mt-4 md:justify-between md:px-5 md:py-3">
          <p className="display min-w-0 flex-1 truncate text-base leading-tight md:text-2xl">{settings.promo.headline}</p>
          <span className="shrink-0 rounded-full bg-ink px-2.5 py-1 text-xs leading-none text-foam md:px-3 md:py-1.5 md:text-sm">{settings.promo.code}</span>
          <Link to="/shop" search={{ q: "" }} className="btn btn-ghost btn-slim shrink-0 md:px-4 md:py-2 md:text-sm">
            <span className="md:hidden">Shop</span>
            <span className="hidden md:inline">{settings.promo.cta}</span>
          </Link>
        </section>
      )}
      <section className="rail mt-8 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {categories
          .filter((c) => c.visible)
          .map((c) => (
            <Link key={c.id} to="/category/$slug" params={{ slug: c.slug }} className="chip shrink-0">
              {c.name}
            </Link>
          ))}
      </section>
      <section className="mt-6 grid grid-cols-2 gap-2.5 md:gap-4 lg:grid-cols-3">
        {grid.map((p, idx) => (
          <div key={p.id} className="rise" style={{ animationDelay: `${idx * 80}ms` }}>
            <ProductCard product={p} />
          </div>
        ))}
      </section>
      {rest.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="display text-3xl md:text-4xl">Also on the shelf</h2>
            <Link to="/shop" search={{ q: "" }} className="text-sm">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 md:gap-4 lg:grid-cols-3">
            {rest.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
      <section className="mt-12 grid gap-4 md:grid-cols-2">
        <div className="glass rounded-[1.75rem] p-8">
          <p className="text-xs tracking-[0.2em] uppercase text-rose-deep">{settings.storeType}</p>
          <h2 className="display mt-2 text-4xl">{settings.cms.title}</h2>
          <p className="muted mt-3">{settings.cms.body}</p>
          <p className="mt-6 flex gap-6 text-sm">
            <span>{settings.cms.stat1}</span>
            <span>{settings.cms.stat2}</span>
          </p>
        </div>
        <div className="glass rounded-[1.75rem] p-8">
          <h2 className="display text-3xl">Notes</h2>
          <ul className="mt-4 grid gap-3">
            {notes.slice(0, 3).map((n) => (
              <li key={n.id}>
                <p>{n.comment}</p>
                <p className="muted text-sm">{n.name} · {n.section}</p>
              </li>
            ))}
          </ul>
          <Link to="/journal" className="btn btn-ghost mt-4">
            Read the journal
          </Link>
        </div>
      </section>
      <p className="muted mt-8 text-center text-xs">Prices shown in {settings.currency}</p>
    </div>
  );
}
