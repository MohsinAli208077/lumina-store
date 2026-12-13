import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Menu, MessageCircle, Search, ShoppingBag, User, X } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { money } from "@/lib/format";
import { hydrateCatalog, priceOf, restoreCustomer, useStore } from "@/lib/store";

const veilStyle = { backdropFilter: "blur(32px)", WebkitBackdropFilter: "blur(32px)" } as const;

export function useScrollLock(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const y = window.scrollY;
    const html = document.documentElement;
    const body = document.body;
    const prev = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: body.style.overflow,
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
    };
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${y}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    return () => {
      html.style.overflow = prev.htmlOverflow;
      body.style.overflow = prev.bodyOverflow;
      body.style.position = prev.position;
      body.style.top = prev.top;
      body.style.left = prev.left;
      body.style.right = prev.right;
      body.style.width = prev.width;
      window.scrollTo(0, y);
    };
  }, [on]);
}

export function Frame({ children }: { children: ReactNode }) {
  return <Chrome>{children}</Chrome>;
}

function Chrome({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const settings = useStore((s) => s.settings);
  const theme = settings.theme || "lumina";
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    void hydrateCatalog();
    void restoreCustomer();
  }, []);
  const admin = path.startsWith("/admin");
  const ready = useStore((s) => s.hydrated);
  if (!ready && !admin) return <div className="min-h-screen" />;
  if (settings.maintenance.enabled && !admin) return <Maintenance />;
  return (
    <div className="min-h-screen">
      {!admin && <Header />}
      <main>{children}</main>
      {!admin && <Footer />}
      {!admin && settings.showWhatsapp !== false && <WhatsApp />}
      {!admin && <CartDrawer />}
    </div>
  );
}

function Header() {
  const settings = useStore((s) => s.settings);
  const cart = useStore((s) => s.cart);
  const [open, setOpen] = useState(false);
  const [bag, setBag] = useState(false);
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const count = cart.reduce((s, l) => s + l.qty, 0);
  useScrollLock(open);
  const go = (e: FormEvent) => {
    e.preventDefault();
    setOpen(false);
    void navigate({ to: "/shop", search: { q } });
  };
  const links = [
    { to: "/shop", label: "Shop" },
    { to: "/journal", label: "Journal" },
    { to: "/support", label: "Care" },
    { to: "/track", label: "Track" },
  ] as const;
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 md:px-6">
      <div className="glass relative z-20 mx-auto flex max-w-6xl items-center gap-3 rounded-full px-3 py-2 md:px-4">
        <button className="grid h-11 w-11 place-items-center md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
        <Link to="/" className="flex min-w-0 items-center gap-2 px-1 md:px-2">
          <img src={settings.logo || "/media/logo.png"} alt="" referrerPolicy="no-referrer" className="h-8 w-8 shrink-0 object-contain md:h-9 md:w-9" />
          <span className="display truncate text-lg tracking-wide md:text-xl">{settings.storeName}</span>
        </Link>
        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link key={l.to} to={l.to} search={l.to === "/shop" ? { q: "" } : undefined} className="rounded-full px-3 py-2 text-sm">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center">
          <form onSubmit={go} className="mr-1 hidden min-w-0 items-center md:flex md:max-w-xs">
            <label className="relative w-full">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input className="field py-2 pl-9" placeholder="Search the atelier" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
          </form>
          <Link to="/account" className="grid h-11 w-11 place-items-center" aria-label="Account">
            <User size={18} />
          </Link>
          <button className="relative grid h-11 w-11 place-items-center" onClick={() => setBag(true)} aria-label="Bag">
            <ShoppingBag size={18} />
            {count > 0 && (
              <span className="absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose px-1 text-[11px] text-foam">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>
      {open &&
        createPortal(
          <div className="veil fixed inset-0 z-[80] flex items-start justify-center px-3 pt-3 md:hidden" style={veilStyle} onClick={() => setOpen(false)}>
            <div className="glass max-h-[calc(100vh-1.5rem)] w-full max-w-6xl overflow-auto rounded-3xl p-4" onClick={(e) => e.stopPropagation()}>
              <div className="mb-3 flex items-center justify-between">
                <p className="display text-xl">{settings.storeName}</p>
                <button className="grid h-11 w-11 place-items-center" aria-label="Close menu" onClick={() => setOpen(false)}>
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={go} className="mb-3">
                <input className="field" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
              </form>
              <div className="grid gap-2">
                {links.map((l) => (
                  <Link key={l.to} to={l.to} search={l.to === "/shop" ? { q: "" } : undefined} className="rounded-2xl px-4 py-3.5 text-base" onClick={() => setOpen(false)}>
                    {l.label}
                  </Link>
                ))}
                <Link to="/account" className="rounded-2xl px-4 py-3.5 text-base" onClick={() => setOpen(false)}>
                  Account
                </Link>
              </div>
            </div>
          </div>,
          document.body,
        )}
      <BagBridge open={bag} onClose={() => setBag(false)} />
    </header>
  );
}

function BagBridge({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    const fn = () => onClose();
    if (open) window.dispatchEvent(new CustomEvent("lumina-bag", { detail: true }));
    window.addEventListener("lumina-bag-close", fn);
    return () => window.removeEventListener("lumina-bag-close", fn);
  }, [open, onClose]);
  return null;
}

export function openBag() {
  window.dispatchEvent(new CustomEvent("lumina-bag", { detail: true }));
}

function CartDrawer() {
  const [open, setOpen] = useState(false);
  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);
  const settings = useStore((s) => s.settings);
  const setQty = useStore((s) => s.setQty);
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener("lumina-bag", on);
    return () => window.removeEventListener("lumina-bag", on);
  }, []);
  const close = () => {
    setOpen(false);
    window.dispatchEvent(new Event("lumina-bag-close"));
  };
  useScrollLock(open);
  const lines = cart
    .map((line) => {
      const product = products.find((p) => p.id === line.productId);
      if (!product) return null;
      return { line, product, price: priceOf(product, line.variantKey) };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  const sub = lines.reduce((s, l) => s + l.price * l.line.qty, 0);
  if (!open) return null;
  return (
    <div className="veil fixed inset-0 z-[80] flex justify-end" style={veilStyle} onClick={close}>
      <aside className="glass h-full w-full max-w-md overflow-y-auto p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="display text-3xl">Your bag</h2>
          <button className="grid h-11 w-11 place-items-center" onClick={close} aria-label="Close bag">
            <X size={18} />
          </button>
        </div>
        {lines.length === 0 && (
          <div className="grid place-items-center py-16 text-center">
            {settings.logo ? (
              <img src={settings.logo} alt="" referrerPolicy="no-referrer" className="mb-4 h-16 w-16 object-contain" />
            ) : null}
            <ShoppingBag className="text-muted" size={32} />
            <p className="muted mt-3">Nothing here yet.</p>
          </div>
        )}
        <ul className="grid gap-3">
          {lines.map(({ line, product, price }) => (
            <li key={line.productId + line.variantKey} className="flex gap-3 rounded-3xl bg-foam/70 p-3">
              <img src={product.image} alt="" referrerPolicy="no-referrer" className="h-20 w-20 rounded-2xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{product.title}</p>
                {line.variantKey && <p className="muted text-sm">{line.variantKey}</p>}
                <p className="mt-1 text-sm">{money(price, settings.currency)}</p>
                <div className="mt-2 flex items-center gap-2">
                  <button className="chip" onClick={() => setQty(product.id, line.variantKey, line.qty - 1)}>-</button>
                  <span>{line.qty}</span>
                  <button className="chip" onClick={() => setQty(product.id, line.variantKey, line.qty + 1)}>+</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        {lines.length > 0 && (
          <div className="mt-5 grid gap-3">
            <p className="flex justify-between">
              <span className="muted">Subtotal</span>
              <span>{money(sub, settings.currency)}</span>
            </p>
            <Link to="/checkout" className="btn btn-rose" onClick={close}>
              Checkout
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}

function Footer() {
  const settings = useStore((s) => s.settings);
  return (
    <footer className="mx-auto mt-10 max-w-6xl px-3 pb-24 md:px-4">
      <div className="glass rounded-[2rem] p-8 md:flex md:items-end md:justify-between">
        <div>
          <p className="display text-4xl">{settings.storeName}</p>
          <p className="muted mt-2 max-w-md">{settings.cms.body}</p>
        </div>
        <div className="mt-6 flex gap-6 text-sm md:mt-0">
          <Link to="/account">Account</Link>
          <Link to="/support">Care</Link>
          <Link to="/track" search={{ order: "", email: "" }}>Track</Link>
        </div>
      </div>
    </footer>
  );
}

function WhatsApp() {
  const settings = useStore((s) => s.settings);
  const href = `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(settings.whatsappPrefill)}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="btn btn-ink fixed bottom-4 right-4 z-40 h-12 w-12 rounded-full p-0 shadow-lg"
      aria-label="WhatsApp"
    >
      <MessageCircle size={18} />
      <span className="sr-only">WhatsApp</span>
    </a>
  );
}

function Maintenance() {
  const m = useStore((s) => s.settings.maintenance);
  const name = useStore((s) => s.settings.storeName);
  return (
    <div className="grid min-h-screen place-items-center px-6">
      <div className="glass max-w-lg rounded-[2rem] p-10 text-center">
        <p className="muted text-sm tracking-[0.2em] uppercase">{name}</p>
        <h1 className="display mt-3 text-5xl">{m.headline}</h1>
        <p className="muted mt-4">{m.message}</p>
        {m.until && <p className="mt-3 text-sm">Expected {m.until}</p>}
      </div>
    </div>
  );
}
