import type { Coupon, ReturnReq, Review, Settings, Ticket } from "./types";

const MIN_PASSWORD = 8;

export function passwordIssue(password: string) {
  if (password.length < MIN_PASSWORD) return `Password must be at least ${MIN_PASSWORD} characters.`;
  return "";
}

export function clip(value: unknown, max: number) {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, max);
}

export function publicSettings(settings: Settings): Settings {
  return { ...settings, adminEmail: "", adminPasswordHash: "" };
}

/** Only the shop-banner code is public. Every other code stays on the server. */
export function publicCoupons(coupons: Coupon[], settings: Settings): Coupon[] {
  if (!settings.promo?.active) return [];
  const code = settings.promo.code.trim().toLowerCase();
  if (!code) return [];
  return coupons.filter((c) => c.active && c.code.trim().toLowerCase() === code);
}

export function cleanReview(review: Review): Review | null {
  const comment = clip(review.comment, 800);
  const productId = clip(review.productId, 80);
  if (comment.length < 2 || !productId) return null;
  const rating = Math.min(5, Math.max(1, Math.round(Number(review.rating) || 1)));
  return {
    id: clip(review.id, 40) || "rv",
    productId,
    name: clip(review.name, 80) || "Guest",
    rating,
    comment,
    date: new Date().toISOString().slice(0, 10),
    approved: false,
    featured: false,
  };
}

export function cleanTicket(ticket: Ticket): Ticket | null {
  const message = clip(ticket.message, 2000);
  const email = clip(ticket.email, 160).toLowerCase();
  if (message.length < 2 || !email.includes("@")) return null;
  return {
    id: clip(ticket.id, 40) || "tk",
    name: clip(ticket.name, 80) || "Guest",
    email,
    topic: clip(ticket.topic, 80) || "General",
    message,
    status: "Open",
    timestamp: new Date().toISOString(),
    adminNote: "",
  };
}

export function cleanReturn(row: ReturnReq): ReturnReq {
  return {
    ...row,
    id: clip(row.id, 40) || "rt",
    orderId: clip(row.orderId, 40),
    email: clip(row.email, 160).toLowerCase(),
    name: clip(row.name, 80),
    productTitle: clip(row.productTitle, 160),
    quantity: Math.min(99, Math.max(1, Math.round(Number(row.quantity) || 1))),
    reason: clip(row.reason, 800),
    requestedDate: new Date().toISOString(),
    returnStatus: "Requested",
    refundStatus: "Pending",
    refundAmount: 0,
    adminNotes: "",
  };
}

export function cleanBuyer<T extends { name: string; email: string; phone: string; address: string; city: string; note: string }>(buyer: T): T {
  return {
    ...buyer,
    name: clip(buyer.name, 80),
    email: clip(buyer.email, 160).toLowerCase(),
    phone: clip(buyer.phone, 40),
    address: clip(buyer.address, 240),
    city: clip(buyer.city, 80),
    note: clip(buyer.note, 400),
  };
}
