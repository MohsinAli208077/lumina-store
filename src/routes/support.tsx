import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/support")({ component: Support });

function Support() {
  const save = useStore((s) => s.saveTicket);
  const customers = useStore((s) => s.customers);
  const email = useStore((s) => s.customerEmail);
  const customer = customers.find((c) => c.email === email);
  const [form, setForm] = useState({ name: customer?.name || "", email: customer?.email || "", topic: "Order", message: "" });
  const [msg, setMsg] = useState("");
  return (
    <div className="mx-auto max-w-xl px-4 pt-10">
      <h1 className="display text-5xl">Care</h1>
      <p className="muted mt-2">Send a note about an order, a payment, or a product.</p>
      <form
        className="glass mt-4 grid gap-3 rounded-[1.75rem] p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.email.includes("@") || form.message.trim().length < 4) {
            setMsg("Email and a short message are required.");
            return;
          }
          save(form);
          setMsg("Received. We will reply on this request.");
          setForm({ ...form, message: "" });
        }}
      >
        <input className="field" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className="field" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <select className="field" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>
          {["Order", "Payment", "Delivery", "Product", "Other"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <textarea className="field" placeholder="How can we help?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
        <button className="btn btn-rose">Send</button>
        {msg && <p className="text-sm">{msg}</p>}
      </form>
    </div>
  );
}
