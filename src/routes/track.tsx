import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { money } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Order, OrderStatus } from "@/lib/types";

type Search = { order: string; email: string };

const STAGES: { key: OrderStatus; kicker: string; blurb: string; scene: string }[] = [
  {
    key: "Pending",
    kicker: "01 · Pending",
    blurb: "The bottle leaves the shelf and settles in the cart.",
    scene: `<svg viewBox="0 0 520 320" xmlns="http://www.w3.org/2000/svg"><rect class="floor" x="0" y="248" width="520" height="72"/><rect x="36" y="78" width="92" height="160" rx="8" fill="#fffaf4" stroke="#e4d6c4"/><rect x="48" y="96" width="18" height="54" rx="6" fill="#f3e4d4" stroke="#cbb79f"/><rect x="74" y="104" width="16" height="46" rx="6" fill="#efe2cf" stroke="#cbb79f"/><rect x="98" y="112" width="14" height="38" rx="5" fill="#f7efe4" stroke="#cbb79f"/><text x="48" y="70" fill="#8a7564" font-size="11" font-family="Outfit, sans-serif" letter-spacing="1.5">SHELF</text><g class="parcel-in"><rect x="150" y="150" width="46" height="62" rx="8" fill="#fffaf4" stroke="#3a2a1c" stroke-width="1.4"/><rect x="162" y="142" width="22" height="12" rx="3" fill="#b8894f"/><rect x="166" y="166" width="14" height="28" rx="4" fill="#f3e4d4" stroke="#cbb79f"/></g><g class="cart-bob"><path d="M250 168 h92 l14 52 h-78 z" fill="#fffaf4" stroke="#3a2a1c" stroke-width="1.6"/><path d="M258 168 l-16 -28 h-22" fill="none" stroke="#3a2a1c" stroke-width="1.6" stroke-linecap="round"/><circle cx="272" cy="232" r="8" fill="#3a2a1c"/><circle cx="328" cy="232" r="8" fill="#3a2a1c"/><circle cx="272" cy="232" r="3" fill="#f6efe4"/><circle cx="328" cy="232" r="3" fill="#f6efe4"/></g><text x="250" y="286" fill="#8a7564" font-size="12" font-family="Outfit, sans-serif">Cart</text></svg>`,
  },
  {
    key: "Dispatched",
    kicker: "02 · Dispatched",
    blurb: "The desk stamps the order and a label slides onto the parcel.",
    scene: `<svg viewBox="0 0 520 320" xmlns="http://www.w3.org/2000/svg"><rect class="floor" x="0" y="248" width="520" height="72"/><rect x="70" y="168" width="380" height="14" rx="3" fill="#e4d6c4"/><g><rect x="168" y="118" width="120" height="78" rx="8" fill="#fffaf4" stroke="#3a2a1c" stroke-width="1.5"/><rect x="184" y="134" width="52" height="8" rx="2" fill="#e8d3b0"/><rect x="184" y="150" width="78" height="6" rx="2" fill="#eadccb"/><rect x="184" y="162" width="64" height="6" rx="2" fill="#eadccb"/></g><g class="label-slide"><rect x="292" y="138" width="86" height="36" rx="4" fill="#3a2a1c"/><text x="304" y="160" fill="#fffaf4" font-size="10" font-family="Outfit, sans-serif" letter-spacing="1">LABEL</text></g><g class="stamp"><circle cx="250" cy="146" r="22" fill="none" stroke="#b8894f" stroke-width="3"/><text x="236" y="150" fill="#b8894f" font-size="9" font-family="Outfit, sans-serif">OUT</text></g><rect x="96" y="86" width="70" height="46" rx="6" fill="#fffaf4" stroke="#e4d6c4"/><text x="108" y="114" fill="#8a7564" font-size="11" font-family="Outfit, sans-serif">DESK</text></svg>`,
  },
  {
    key: "Shipped",
    kicker: "03 · Shipped",
    blurb: "The van takes the road. Wheels turn, dust stays behind.",
    scene: `<svg viewBox="0 0 520 320" xmlns="http://www.w3.org/2000/svg"><rect width="520" height="320" fill="#f7f1e8"/><circle cx="420" cy="78" r="28" fill="#f3e4d4"/><rect class="floor" x="0" y="230" width="520" height="90"/><rect x="0" y="226" width="520" height="4" fill="#d8c6b0"/><g class="dust"><circle cx="150" cy="214" r="4" fill="#cbb79f"/><circle cx="132" cy="220" r="3" fill="#cbb79f"/><circle cx="118" cy="212" r="2" fill="#cbb79f"/></g><g class="truck"><rect x="168" y="142" width="132" height="70" rx="6" fill="#fffaf4" stroke="#3a2a1c" stroke-width="1.6"/><path d="M300 158 h52 l28 28 v26 h-80 z" fill="#f3e4d4" stroke="#3a2a1c" stroke-width="1.6"/><rect x="318" y="166" width="28" height="18" rx="2" fill="#efe6da" stroke="#cbb79f"/><text x="184" y="182" fill="#b8894f" font-size="11" font-family="Fraunces, serif" letter-spacing="1">STORE</text><g class="wheel"><circle cx="214" cy="216" r="14" fill="#3a2a1c"/><circle cx="214" cy="216" r="5" fill="#f6efe4"/></g><g class="wheel"><circle cx="292" cy="216" r="14" fill="#3a2a1c"/><circle cx="292" cy="216" r="5" fill="#f6efe4"/></g><g class="wheel"><circle cx="352" cy="216" r="14" fill="#3a2a1c"/><circle cx="352" cy="216" r="5" fill="#f6efe4"/></g></g></svg>`,
  },
  {
    key: "Handed Over to Delivery Man",
    kicker: "04 · Handed over",
    blurb: "The desk hand passes the parcel to the delivery man.",
    scene: `<svg viewBox="0 0 520 320" xmlns="http://www.w3.org/2000/svg"><rect class="floor" x="0" y="250" width="520" height="70"/><circle cx="118" cy="108" r="22" fill="#f3e4d4" stroke="#3a2a1c" stroke-width="1.4"/><rect x="96" y="132" width="46" height="70" rx="16" fill="#fffaf4" stroke="#3a2a1c" stroke-width="1.4"/><circle cx="402" cy="104" r="22" fill="#eadccb" stroke="#3a2a1c" stroke-width="1.4"/><rect x="378" y="128" width="50" height="78" rx="16" fill="#3a2a1c"/><text x="386" y="168" fill="#f6efe4" font-size="9" font-family="Outfit, sans-serif">COURIER</text><g class="arm-out"><path d="M140 168 C180 176, 210 170, 236 162" fill="none" stroke="#c4a07a" stroke-width="10" stroke-linecap="round"/><circle cx="242" cy="160" r="9" fill="#e7cbb0" stroke="#3a2a1c" stroke-width="1.2"/></g><g class="arm-in"><path d="M390 166 C350 178, 318 172, 292 164" fill="none" stroke="#8b5e3c" stroke-width="10" stroke-linecap="round"/><circle cx="286" cy="162" r="9" fill="#e7cbb0" stroke="#3a2a1c" stroke-width="1.2"/></g><g class="box-pass"><rect x="214" y="132" width="54" height="40" rx="6" fill="#fffaf4" stroke="#3a2a1c" stroke-width="1.4"/><path d="M214 146 h54" stroke="#b8894f" stroke-width="3"/><path d="M241 132 v40" stroke="#b8894f" stroke-width="3"/></g><text x="86" y="286" fill="#8a7564" font-size="12" font-family="Outfit, sans-serif">Atelier</text><text x="360" y="286" fill="#8a7564" font-size="12" font-family="Outfit, sans-serif">Delivery man</text></svg>`,
  },
  {
    key: "Received",
    kicker: "05 · Received",
    blurb: "One hand offers the parcel. The other takes it home.",
    scene: `<svg viewBox="0 0 520 320" xmlns="http://www.w3.org/2000/svg"><rect class="floor" x="0" y="250" width="520" height="70"/><circle cx="132" cy="96" r="20" fill="#eadccb" stroke="#3a2a1c"/><rect x="110" y="118" width="46" height="64" rx="14" fill="#3a2a1c"/><circle cx="392" cy="98" r="20" fill="#f3e4d4" stroke="#3a2a1c"/><rect x="368" y="120" width="48" height="66" rx="14" fill="#fffaf4" stroke="#3a2a1c"/><g class="give"><path d="M154 168 C190 186, 214 178, 236 166" fill="none" stroke="#8b5e3c" stroke-width="11" stroke-linecap="round"/><ellipse cx="246" cy="164" rx="16" ry="10" fill="#e7cbb0" stroke="#3a2a1c" stroke-width="1.2"/></g><g class="receive"><path d="M372 170 C340 188, 312 180, 286 168" fill="none" stroke="#c4a07a" stroke-width="11" stroke-linecap="round"/><ellipse cx="276" cy="166" rx="16" ry="10" fill="#e7cbb0" stroke="#3a2a1c" stroke-width="1.2"/></g><g class="gift"><g class="ribbon"><rect x="214" y="128" width="58" height="44" rx="6" fill="#fffaf4" stroke="#3a2a1c" stroke-width="1.4"/><path d="M214 146 h58" stroke="#b8894f" stroke-width="4"/><path d="M243 128 v44" stroke="#b8894f" stroke-width="4"/><path d="M243 128 c-10 -12, -18 -8, -14 2" fill="none" stroke="#b8894f" stroke-width="2"/><path d="M243 128 c10 -12, 18 -8, 14 2" fill="none" stroke="#b8894f" stroke-width="2"/></g></g><text x="92" y="286" fill="#8a7564" font-size="12" font-family="Outfit, sans-serif">Courier</text><text x="360" y="286" fill="#8a7564" font-size="12" font-family="Outfit, sans-serif">Received</text></svg>`,
  },
];

export const Route = createFileRoute("/track")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    order: typeof search.order === "string" ? search.order : "",
    email: typeof search.email === "string" ? search.email : "",
  }),
  component: Track,
});

function liveIndex(status: string) {
  const i = STAGES.findIndex((s) => s.key === status);
  return i < 0 ? 0 : i;
}

function Track() {
  const ready = useStore((s) => s.customerReady);
  const email = useStore((s) => s.customerEmail);
  const orders = useStore((s) => s.orders);
  const currency = useStore((s) => s.settings.currency);
  const storeName = useStore((s) => s.settings.storeName);
  const mine = orders.filter((o) => email && o.buyer.email.toLowerCase() === email.toLowerCase());
  const [pick, setPick] = useState("");
  const found = mine.find((o) => o.orderId === pick) || mine[0];
  return (
    <div className="journey mx-auto max-w-5xl px-4 pt-8 pb-16">
      <style>{JOURNEY_CSS}</style>
      <h1 className="display text-5xl">Track</h1>
      {!ready && <div className="min-h-[40vh]" />}
      {ready && !email && (
        <p className="muted mt-4">
          <Link to="/account" className="underline">Sign in</Link> to see your order.
        </p>
      )}
      {ready && email && mine.length === 0 && <p className="muted mt-4">No orders on this account yet.</p>}
      {found && mine.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {mine.map((o) => (
            <button key={o.orderId} type="button" className={(found.orderId === o.orderId ? "chip chip-on" : "chip")} onClick={() => setPick(o.orderId)}>
              {o.orderId}
            </button>
          ))}
        </div>
      )}
      {found && <Journey order={found} currency={currency} storeName={storeName} />}
    </div>
  );
}

function Journey({ order, currency, storeName }: { order: Order; currency: string; storeName: string }) {
  const live = liveIndex(order.shippingStatus);
  const [index, setIndex] = useState(live);
  useEffect(() => {
    setIndex(live);
  }, [live, order.orderId]);
  const stage = STAGES[index] || STAGES[0];
  const names = order.items.map((item) => item.name).join(", ");
  return (
    <div className="mt-8">
      <header className="bar">
        <div className="mark">{storeName}</div>
        <div className="eyebrow">Order journey</div>
      </header>
      <h2 className="journey-title">From the shelf to the door.</h2>
      <p className="lede">The stage below is the status set on the desk. It updates when the order is updated.</p>
      <div className="order">
        <section className="stage">
          <div className="scene" dangerouslySetInnerHTML={{ __html: stage.scene }} />
          <div className="caption">
            <div>
              <div className="step-no">{stage.kicker}</div>
              <h3>{stage.key}</h3>
              <p>{stage.blurb}</p>
            </div>
          </div>
        </section>
        <aside className="meta">
          <div className="pill"><span className="dot" /> {order.shippingStatus}</div>
          <h3>{order.orderId}</h3>
          <p className="sub">{names || "Order"} · {order.buyer.city}</p>
          <div className="rows">
            <div className="row"><span>Placed</span><b>{new Date(order.timestamp).toLocaleString()}</b></div>
            <div className="row"><span>Pieces</span><b>{names}</b></div>
            <div className="row"><span>Total</span><b>{money(order.totalAmount, currency)}</b></div>
            <div className="row"><span>Pay</span><b>{order.paymentStatus}</b></div>
            {order.trackingId ? <div className="row"><span>Tracking</span><b>{order.trackingId}</b></div> : null}
          </div>
          <div className="steps">
            {STAGES.map((s, i) => (
              <button key={s.key} type="button" className={`step ${i === index ? "active" : ""} ${i < live ? "done" : ""}`} onClick={() => setIndex(i)}>
                <span className="n">{String(i + 1).padStart(2, "0")}</span>
                <span><b>{s.key}</b><small>{s.blurb}</small></span>
              </button>
            ))}
          </div>
          {index !== live && (
            <button className="solid mt" type="button" onClick={() => setIndex(live)}>Back to desk status</button>
          )}
          <ol className="timeline">
            {order.timeline.map((t, i) => (
              <li key={t.timestamp + i}><b>{t.status}</b> · {new Date(t.timestamp).toLocaleString()} · {t.note}</li>
            ))}
          </ol>
        </aside>
      </div>
    </div>
  );
}

const JOURNEY_CSS = `
.journey .bar { display:flex; align-items:center; justify-content:space-between; gap:16px; margin:28px 0 8px; }
.journey .mark { font-family: Fraunces, serif; letter-spacing: 0.18em; font-size: 14px; }
.journey .eyebrow { font-size: 12px; letter-spacing: 0.18em; text-transform: uppercase; color: #8a7564; }
.journey .journey-title { font-family: Fraunces, serif; font-weight: 500; font-size: clamp(32px, 5vw, 52px); margin: 8px 0 6px; letter-spacing: -0.03em; }
.journey .lede { color: #8a7564; max-width: 46ch; line-height: 1.55; margin: 0 0 28px; }
.journey .order { display:grid; grid-template-columns: 1.2fr 0.8fr; gap: 18px; }
@media (max-width: 780px) { .journey .order { grid-template-columns: 1fr; } .journey .bar { flex-direction: column; align-items: flex-start; } }
.journey .stage, .journey .meta { background:#fffaf4; border:1px solid #e4d6c4; border-radius:22px; box-shadow: 0 18px 50px rgba(58,42,28,0.08); }
.journey .stage { padding: 18px 18px 8px; overflow:hidden; }
.journey .scene { height: 320px; border-radius: 16px; background: linear-gradient(180deg,#fbf6ef 0%,#f3e7d8 100%); position:relative; overflow:hidden; }
.journey .scene svg { width:100%; height:100%; display:block; }
.journey .caption { display:flex; justify-content:space-between; align-items:baseline; padding:14px 6px 10px; gap:12px; }
.journey .caption h3 { font-family: Fraunces, serif; font-weight: 500; font-size: 22px; margin: 0; }
.journey .caption p { margin: 4px 0 0; color:#8a7564; font-size: 14px; }
.journey .step-no { font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase; color:#b8894f; }
.journey .meta { padding: 22px; }
.journey .pill { display:inline-flex; align-items:center; gap:8px; background:#f3e4d4; color:#8b5e3c; border-radius:999px; padding:6px 12px; font-size:12px; letter-spacing:0.08em; text-transform:uppercase; }
.journey .dot { width:7px; height:7px; border-radius:50%; background:#b8894f; box-shadow:0 0 0 0 rgba(184,137,79,.6); animation: jpulse 1.8s infinite; }
@keyframes jpulse { 70% { box-shadow: 0 0 0 8px rgba(184,137,79,0); } 100% { box-shadow: 0 0 0 0 rgba(184,137,79,0); } }
.journey .meta h3 { font-family: Fraunces, serif; font-weight: 500; margin: 14px 0 4px; font-size: 26px; }
.journey .meta .sub { color:#8a7564; margin: 0 0 18px; font-size: 14px; }
.journey .rows { display:grid; gap:10px; margin-bottom:18px; }
.journey .row { display:flex; justify-content:space-between; gap:12px; font-size:14px; border-bottom:1px solid #e4d6c4; padding-bottom:8px; }
.journey .row span { color:#8a7564; }
.journey .row b { text-align:right; }
.journey .steps { display:grid; gap:6px; }
.journey .step { display:grid; grid-template-columns: 28px 1fr; gap:10px; align-items:center; text-align:left; background:transparent; border:1px solid transparent; border-radius:12px; padding:8px; cursor:pointer; color:inherit; font:inherit; }
.journey .step:hover { background:#fbf6ef; }
.journey .step.active { background:#f8efe4; border-color:#e8d3b0; }
.journey .step .n { width:28px; height:28px; border-radius:50%; display:grid; place-items:center; border:1px solid #e4d6c4; font-size:12px; color:#8a7564; }
.journey .step.done .n, .journey .step.active .n { background:#3a2a1c; color:#fffaf4; border-color:#3a2a1c; }
.journey .step small { display:block; color:#8a7564; font-size:12px; }
.journey .step b { font-weight:500; }
.journey .solid { border-radius:999px; padding:10px 16px; font:inherit; cursor:pointer; background:#3a2a1c; color:#fffaf4; border:1px solid #3a2a1c; }
.journey .solid.mt { margin-top: 12px; }
.journey .timeline { margin: 16px 0 0; padding: 0; list-style: none; display:grid; gap:6px; font-size:12px; color:#8a7564; }
.journey .floor { fill:#eadccb; }
.journey .parcel-in { animation: intoCart 2.4s cubic-bezier(.4,.1,.2,1) infinite; }
@keyframes intoCart { 0% { transform: translate(-90px,-40px) rotate(-8deg); opacity:0; } 25% { opacity:1; } 62% { transform: translate(18px,8px) rotate(0deg); } 78%,100% { transform: translate(18px,18px); opacity:1; } }
.journey .cart-bob { animation: jbob 2.4s ease-in-out infinite; transform-origin: 240px 210px; }
@keyframes jbob { 0%,55% { transform: translateX(0); } 70% { transform: translateX(6px); } 85% { transform: translateX(-2px); } 100% { transform: translateX(0); } }
.journey .stamp { transform-origin: 250px 150px; animation: jstamp 2.2s ease-in-out infinite; }
@keyframes jstamp { 0%,15% { transform: translateY(-46px); opacity:0; } 35% { opacity:1; transform: translateY(0); } 48% { transform: translateY(6px) scale(.98); } 70%,100% { transform: translateY(0); opacity:1; } }
.journey .label-slide { animation: jlabel 2.2s ease infinite; }
@keyframes jlabel { 0% { transform: translateX(-70px); opacity:0; } 40%,100% { opacity:1; transform: translateX(0); } }
.journey .truck { animation: jdrive 3.2s cubic-bezier(.45,.05,.25,1) infinite; }
@keyframes jdrive { 0% { transform: translateX(-180px); } 70% { transform: translateX(40px); } 100% { transform: translateX(220px); } }
.journey .wheel { transform-box: fill-box; transform-origin: center; animation: jspin .6s linear infinite; }
@keyframes jspin { to { transform: rotate(360deg); } }
.journey .dust { animation: jdust 3.2s linear infinite; }
@keyframes jdust { 0% { opacity:0; transform: translateX(0); } 20% { opacity:.55; } 100% { opacity:0; transform: translateX(-40px); } }
.journey .arm-out { transform-origin: 150px 190px; animation: jreach 2.6s ease-in-out infinite; }
@keyframes jreach { 0%,100% { transform: rotate(8deg); } 50% { transform: rotate(-6deg); } }
.journey .arm-in { transform-origin: 390px 188px; animation: jtake 2.6s ease-in-out infinite; }
@keyframes jtake { 0%,100% { transform: rotate(-8deg); } 50% { transform: rotate(4deg); } }
.journey .box-pass { animation: jpass 2.6s ease-in-out infinite; }
@keyframes jpass { 0% { transform: translate(0,0); } 50% { transform: translate(78px,-6px); } 100% { transform: translate(150px,2px); } }
.journey .give { transform-origin: 170px 200px; animation: jgive 2.8s ease-in-out infinite; }
@keyframes jgive { 0%,100% { transform: translateX(0) rotate(4deg); } 45% { transform: translateX(36px) rotate(-2deg); } }
.journey .receive { transform-origin: 400px 200px; animation: jreceive 2.8s ease-in-out infinite; }
@keyframes jreceive { 0%,100% { transform: translateX(0); } 55% { transform: translateX(-28px); } }
.journey .gift { animation: jgift 2.8s ease-in-out infinite; }
@keyframes jgift { 0% { transform: translate(0,0); } 50%,100% { transform: translate(92px,-8px); } }
.journey .ribbon { animation: jbow 2.8s ease infinite; transform-origin: center; }
@keyframes jbow { 0%,40%,100% { transform: scale(1); } 55% { transform: scale(1.08); } }
`;
