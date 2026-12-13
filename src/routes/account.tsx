import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { money } from "@/lib/format";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/account")({ component: Account });

function Account() {
  const email = useStore((s) => s.customerEmail);
  const ready = useStore((s) => s.customerReady);
  const customers = useStore((s) => s.customers);
  const customer = customers.find((c) => c.email === email);
  const allOrders = useStore((s) => s.orders);
  const orders = allOrders.filter((o) => email && o.buyer.email.toLowerCase() === email.toLowerCase());
  const currency = useStore((s) => s.settings.currency);
  const login = useStore((s) => s.loginCustomer);
  const register = useStore((s) => s.registerCustomer);
  const logout = useStore((s) => s.logoutCustomer);
  const requestReset = useStore((s) => s.requestReset);
  const confirmReset = useStore((s) => s.confirmReset);
  const saveReturn = useStore((s) => s.saveReturn);
  const [mode, setMode] = useState<"in" | "up" | "reset">("in");
  const [form, setForm] = useState({ name: "", email: "", phone: "", address: "", city: "", password: "", marketing: true });
  const [msg, setMsg] = useState("");
  const [code, setCode] = useState("");
  const [shown, setShown] = useState("");
  const [ret, setRet] = useState({ orderId: "", productTitle: "", quantity: 1, reason: "" });
  if (!ready) return <div className="min-h-[40vh]" />;
  if (!email) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-10">
        <div className="glass rounded-[2rem] p-6">
          <h1 className="display text-5xl">{mode === "up" ? "Create an account" : mode === "reset" ? "Reset password" : "Welcome back"}</h1>
          <div className="mt-4 flex gap-2">
            {(["in", "up", "reset"] as const).map((m) => (
              <button key={m} className={mode === m ? "chip chip-on" : "chip"} onClick={() => setMode(m)}>
                {m === "in" ? "Sign in" : m === "up" ? "Register" : "Reset"}
              </button>
            ))}
          </div>
          <form
            className="mt-4 grid gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (mode === "in") setMsg((await login(form.email, form.password)) || "Signed in.");
              if (mode === "up") {
                const err = await register({ ...form, marketing: form.marketing });
                setMsg(err || "Account ready.");
              }
              if (mode === "reset" && !shown) {
                const err = await requestReset(form.email);
                if (err) setMsg(err);
                else {
                  setShown("sent");
                  setMsg("If an account exists for that email, a reset code is on its way. It expires in 30 minutes.");
                }
              } else if (mode === "reset") {
                setMsg((await confirmReset(form.email, code, form.password)) || "Password updated. Sign in.");
              }
            }}
          >
            {mode === "up" && (
              <>
                <input className="field" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <input className="field" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                <input className="field" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                <input className="field" placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.marketing} onChange={(e) => setForm({ ...form, marketing: e.target.checked })} />
                  Email me about new pieces
                </label>
              </>
            )}
            <input className="field" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input className="field" placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            {mode === "reset" && shown && <input className="field" placeholder="Code from your email" value={code} onChange={(e) => setCode(e.target.value)} />}
            <button className="btn btn-rose">{mode === "up" ? "Create" : mode === "reset" ? "Continue" : "Sign in"}</button>
            {msg && <p className="text-sm">{msg}</p>}
          </form>
        </div>
      </div>
    );
  }
  const person = customer || { name: "", email, phone: "", address: "", city: "", passwordHash: "", joined: "", marketing: false };
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8">
      <div className="flex items-end justify-between">
        <div>
          <p className="muted text-sm">{person.email}</p>
          <h1 className="display text-5xl">{person.name || "Your account"}</h1>
        </div>
        <button className="btn btn-ghost" onClick={logout}>Sign out</button>
      </div>
      <section className="mt-6 grid gap-3">
        {orders.length === 0 && <p className="muted">No orders yet.</p>}
        {orders.map((o) => (
          <article key={o.orderId} className="glass rounded-[1.5rem] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">{o.orderId}</p>
              <p className="text-sm">{o.shippingStatus} · {o.paymentStatus}</p>
            </div>
            <p className="muted text-sm">{new Date(o.timestamp).toLocaleString()} · {money(o.totalAmount, currency)}</p>
            <ul className="mt-2 text-sm">
              {o.items.map((it) => (
                <li key={it.name + it.variant}>{it.name} {it.variant && `· ${it.variant}`} × {it.quantity}</li>
              ))}
            </ul>
            <Link to="/track" search={{ order: o.orderId, email: o.buyer.email }} className="mt-2 inline-block text-sm">
              Track
            </Link>
          </article>
        ))}
      </section>
      <form
        className="glass mt-6 grid gap-3 rounded-[1.75rem] p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          const err = await saveReturn({
            orderId: ret.orderId.trim(),
            email: person.email,
            name: person.name,
            productTitle: ret.productTitle,
            quantity: Number(ret.quantity) || 1,
            reason: ret.reason,
            refundAmount: 0,
          });
          setMsg(err || "Return requested.");
        }}
      >
        <h2 className="display text-3xl">Request a return</h2>
        <input className="field" placeholder="Order id" value={ret.orderId} onChange={(e) => setRet({ ...ret, orderId: e.target.value })} />
        <input className="field" placeholder="Piece name" value={ret.productTitle} onChange={(e) => setRet({ ...ret, productTitle: e.target.value })} />
        <input className="field" placeholder="Quantity" type="number" value={ret.quantity} onChange={(e) => setRet({ ...ret, quantity: Number(e.target.value) })} />
        <textarea className="field" placeholder="Reason" value={ret.reason} onChange={(e) => setRet({ ...ret, reason: e.target.value })} />
        <button className="btn btn-ink">Send request</button>
        {msg && <p className="text-sm">{msg}</p>}
      </form>
    </div>
  );
}
