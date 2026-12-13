export function digest(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return slug || "item";
}

export function money(amount: number, currency: string) {
  const n = Math.round(amount).toLocaleString("en-PK");
  if (currency === "PKR" || currency === "Rs") return `Rs ${n}`;
  return `${currency} ${n}`;
}

export function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
}

export function variantKey(selected: Record<string, string>) {
  return Object.entries(selected)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${v}`)
    .join(" · ");
}

export function unitPrice(
  price: number,
  variants: { name: string; values: { label: string; priceDelta: number }[] }[],
  key: string,
) {
  if (!key) return price;
  let next = price;
  for (const group of variants) {
    const hit = group.values.find((v) => key.includes(`${group.name}: ${v.label}`));
    if (hit) next += hit.priceDelta;
  }
  return next;
}
