import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { money } from "@/lib/format";
import { couponOff, deliveryFee, priceOf, useStore } from "@/lib/store";

export const Route = createFileRoute("/checkout")({ component: Checkout });

function Checkout() {
  const navigate = useNavigate();
  const settings = useStore((s) => s.settings);
  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);
  const coupons = useStore((s) => s.coupons);
  const place = useStore((s) => s.placeOrder);
  const customers = useStore((s) => s.customers);
  const email = useStore((s) => s.customerEmail);
  const customer = customers.find((c) => c.email === email);
  const [buyer, setBuyer] = useState({
    name: customer?.name || "",
    email: customer?.email || "",
    phone: customer?.phone || "",
    address: customer?.address || "",
    city: customer?.city || settings.shipping.cities[0]?.city || "",
    note: "",
  });
  const [speed, setSpeed] = useState<"standard" | "express">("standard");
  const [pay, setPay] = useState<"cod" | "advance">(settings.payments.cod ? "cod" : "advance");
  const [code, setCode] = useState(settings.promo.active ? settings.promo.code : "");
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState("");
  const lines = cart
    .map((l) => {
      const p = products.find((x) => x.id === l.productId);
      if (!p) return null;
      return { l, p, price: priceOf(p, l.variantKey) };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  const sub = lines.reduce((s, l) => s + l.price * l.l.qty, 0);
  const known = coupons.some((c) => c.code.toLowerCase() === code.trim().toLowerCase());
  const applied = known ? couponOff(coupons, code, sub) : { off: 0, error: "", coupon: undefined };
  const fee = deliveryFee(settings, buyer.city, Math.max(0, sub - (applied.error ? 0 : applied.off)), speed);
  const adv =
    pay === "advance" ? Math.round((Math.max(0, sub - (applied.error ? 0 : applied.off)) * settings.payments.advanceDiscountPercent) / 100) : 0;
  const off = applied.error ? 0 : applied.off;
  const total = Math.max(0, sub - off - adv + fee);
  const payInfo = settings.payments;
  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 pt-8 md:grid-cols-[1.2fr_0.8fr]">
      <form
        className="glass grid gap-3 rounded-[2rem] p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          const res = await place({ buyer, speed, paymentType: pay, couponCode: code });
          setMsg(res.message);
          if (res.ok && res.orderId) {
            setDone(res.orderId);
            void navigate({ to: "/track", search: { order: res.orderId, email: buyer.email } });
          }
        }}
      >
        <h1 className="display text-5xl">Checkout</h1>
        <input className="field" placeholder="Full name" value={buyer.name} onChange={(e) => setBuyer({ ...buyer, name: e.target.value })} />
        <input className="field" placeholder="Email" value={buyer.email} onChange={(e) => setBuyer({ ...buyer, email: e.target.value })} />
        <input className="field" placeholder="Phone" value={buyer.phone} onChange={(e) => setBuyer({ ...buyer, phone: e.target.value })} />
        <select className="field" value={buyer.city} onChange={(e) => setBuyer({ ...buyer, city: e.target.value })}>
          {settings.shipping.cities.filter((c) => c.enabled).map((c) => (
            <option key={c.city}>{c.city}</option>
          ))}
        </select>
        <textarea className="field" placeholder="Address and landmark" value={buyer.address} onChange={(e) => setBuyer({ ...buyer, address: e.target.value })} />
        <input className="field" placeholder="Note for the rider" value={buyer.note} onChange={(e) => setBuyer({ ...buyer, note: e.target.value })} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={speed === "standard" ? "chip chip-on" : "chip"} onClick={() => setSpeed("standard")}>
            Standard · {settings.shipping.days}
          </button>
          <button type="button" className={speed === "express" ? "chip chip-on" : "chip"} onClick={() => setSpeed("express")}>
            Express
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {payInfo.cod && (
            <button type="button" className={pay === "cod" ? "chip chip-on" : "chip"} onClick={() => setPay("cod")}>
              Cash on delivery
            </button>
          )}
          {payInfo.advance && (
            <button type="button" className={pay === "advance" ? "chip chip-on" : "chip"} onClick={() => setPay("advance")}>
              Advance · {payInfo.advanceDiscountPercent}% off
            </button>
          )}
        </div>
        <input className="field" placeholder="Coupon" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        {code && !known && <p className="muted text-sm">This code is checked when you place the order. It is not shown on the shop.</p>}
        {code && known && applied.error && <p className="text-sm text-rose-deep">{applied.error}</p>}
        <button className="btn btn-rose" disabled={!lines.length}>Place order</button>
        {msg && <p className="text-sm">{msg}</p>}
        {done && <Link to="/track" search={{ order: done, email: buyer.email }}>Track {done}</Link>}
      </form>
      <aside className="glass h-fit rounded-[2rem] p-6">
        <h2 className="display text-3xl">Summary</h2>
        <ul className="mt-3 grid gap-2 text-sm">
          {lines.map(({ l, p, price }) => (
            <li key={p.id + l.variantKey} className="flex justify-between gap-3">
              <span>{p.title} × {l.qty}</span>
              <span>{money(price * l.qty, settings.currency)}</span>
            </li>
          ))}
        </ul>
        <div className="muted mt-4 grid gap-1 text-sm">
          <Row k="Subtotal" v={money(sub, settings.currency)} />
          <Row k="Delivery" v={fee === 0 ? "Free" : money(fee, settings.currency)} />
          {off > 0 && <Row k="Coupon" v={`− ${money(off, settings.currency)}`} />}
          {adv > 0 && <Row k="Advance saving" v={`− ${money(adv, settings.currency)}`} />}
        </div>
        <p className="mt-3 flex justify-between text-lg">
          <span>Total</span>
          <span>{money(total, settings.currency)}</span>
        </p>
        {pay === "advance" && (
          <div className="mt-4 rounded-3xl bg-blush/70 p-4 text-sm">
            <p className="font-medium">{payInfo.guideTitle}</p>
            <p className="mt-1">{payInfo.guide}</p>
            <p className="mt-2">JazzCash · {payInfo.jazzcashName} · {payInfo.jazzcashNumber}</p>
            <p>Easypaisa · {payInfo.easypaisaName} · {payInfo.easypaisaNumber}</p>
            <p>{payInfo.bankName} · {payInfo.bankTitle}</p>
            <p>{payInfo.bankIban}</p>
            <a
              className="btn btn-ink mt-3"
              href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Payment proof for my Lumina order. Name: ${buyer.name}`)}`}
              target="_blank"
              rel="noreferrer"
            >
              Send payment proof on WhatsApp
            </a>
          </div>
        )}
      </aside>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <p className="flex justify-between">
      <span>{k}</span>
      <span>{v}</span>
    </p>
  );
}
