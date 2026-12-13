import assert from "node:assert/strict";
import test from "node:test";
import { cleanReturn, cleanReview, cleanTicket, passwordIssue, publicCoupons, publicSettings } from "./catalog-guard.ts";
import type { Coupon, Settings } from "./types.ts";

function settings(partial: Partial<Settings> = {}): Settings {
  return {
    storeName: "Lumina",
    storeType: "shop",
    tagline: "",
    heroKicker: "",
    currency: "PKR",
    theme: "lumina",
    showWhatsapp: true,
    announcement: "",
    logo: "",
    emailPoster: "",
    seoTitle: "",
    seoDescription: "",
    adminEmail: "owner@shop.test",
    adminPasswordHash: "deadbeef",
    maintenance: { enabled: false, headline: "", message: "", until: "" },
    cms: { title: "", body: "", stat1: "", stat2: "" },
    whatsapp: "",
    whatsappPrefill: "",
    payments: {
      cod: true,
      advance: true,
      advanceDiscountPercent: 0,
      guideTitle: "",
      guide: "",
      jazzcashName: "",
      jazzcashNumber: "",
      easypaisaName: "",
      easypaisaNumber: "",
      bankName: "",
      bankTitle: "",
      bankIban: "",
    },
    shipping: { standardFee: 0, expressFee: 0, freeOver: 0, days: "", cities: [] },
    promo: { active: true, headline: "", text: "", code: "HELLO", endsAt: "", cta: "" },
    ...partial,
  };
}

const coupons: Coupon[] = [
  { code: "HELLO", discountType: "percentage", discountValue: 10, minOrderValue: 0, expiresAt: "", usageLimit: 0, timesUsed: 1, active: true },
  { code: "SECRET50", discountType: "fixed", discountValue: 500, minOrderValue: 0, expiresAt: "", usageLimit: 0, timesUsed: 0, active: true },
];

test("public catalog keeps the banner code and hides private coupons", () => {
  const shown = publicCoupons(coupons, settings());
  assert.deepEqual(shown.map((c) => c.code), ["HELLO"]);
  assert.deepEqual(publicCoupons(coupons, settings({ promo: { ...settings().promo, active: false } })), []);
});

test("public settings drop the desk email and password hash", () => {
  const next = publicSettings(settings());
  assert.equal(next.adminEmail, "");
  assert.equal(next.adminPasswordHash, "");
  assert.equal(next.storeName, "Lumina");
});

test("password policy rejects short passwords", () => {
  assert.match(passwordIssue("short"), /8/);
  assert.equal(passwordIssue("long-enough"), "");
});

test("shopper review cannot approve itself or keep a featured flag", () => {
  const review = cleanReview({
    id: "rv_evil",
    productId: "p1",
    name: "A",
    rating: 99,
    comment: "Nice piece",
    date: "1999-01-01",
    approved: true,
    featured: true,
  });
  assert.ok(review);
  assert.equal(review?.approved, false);
  assert.equal(review?.featured, false);
  assert.equal(review?.rating, 5);
  assert.equal(cleanReview({ ...review!, comment: " " }), null);
});

test("ticket and return payloads cannot close, refund, or write admin notes", () => {
  const ticket = cleanTicket({
    id: "tk_1",
    name: "A",
    email: "a@b.co",
    topic: "Fit",
    message: "Help",
    status: "Closed",
    timestamp: "",
    adminNote: "secret note",
  });
  assert.equal(ticket?.status, "Open");
  assert.equal(ticket?.adminNote, "");

  const row = cleanReturn({
    id: "rt_1",
    orderId: "LM-1",
    email: "A@B.co",
    name: "A",
    productTitle: "Lamp",
    quantity: 4,
    reason: "Broken",
    requestedDate: "",
    returnStatus: "Refunded",
    refundStatus: "Processed",
    refundAmount: 99999,
    adminNotes: "pay them",
  });
  assert.equal(row.returnStatus, "Requested");
  assert.equal(row.refundStatus, "Pending");
  assert.equal(row.refundAmount, 0);
  assert.equal(row.adminNotes, "");
  assert.equal(row.email, "a@b.co");
});
