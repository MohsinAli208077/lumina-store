import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/journal")({ component: Journal });

function Journal() {
  const settings = useStore((s) => s.settings);
  const notes = useStore((s) => s.notes);
  const add = useStore((s) => s.addNote);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [section, setSection] = useState("Hero");
  return (
    <div className="mx-auto max-w-3xl px-4 pt-10">
      <p className="text-xs tracking-[0.2em] uppercase text-rose-deep">{settings.storeType}</p>
      <h1 className="display text-5xl">{settings.cms.title}</h1>
      <p className="muted mt-3 max-w-xl">{settings.cms.body}</p>
      <p className="mt-4 text-sm">{settings.cms.stat1} · {settings.cms.stat2}</p>
      <ul className="mt-8 grid gap-3">
        {notes.map((n) => (
          <li key={n.id} className="glass rounded-[1.5rem] p-4">
            <p>{n.comment}</p>
            <p className="muted mt-1 text-sm">{n.name} · {n.section} · {n.rating}/5</p>
          </li>
        ))}
      </ul>
      <form
        className="glass mt-6 grid gap-3 rounded-[1.75rem] p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || comment.trim().length < 3) return;
          add({ name: name.trim(), comment: comment.trim(), section, rating: 5 });
          setComment("");
        }}
      >
        <h2 className="display text-3xl">Leave a note on the room</h2>
        <input className="field" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <select className="field" value={section} onChange={(e) => setSection(e.target.value)}>
          {["Hero", "Shelf", "Ritual", "Care"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <textarea className="field" placeholder="A line about the shop" value={comment} onChange={(e) => setComment(e.target.value)} />
        <button className="btn btn-ink">Post</button>
      </form>
    </div>
  );
}
