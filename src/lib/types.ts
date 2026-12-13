export type Variant = {
  id: string;
  name: string;
  values: { label: string; priceDelta: number }[];
};

export type Product = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  price: number;
  originalPrice?: number;
  sku: string;
  stock: number;
  lowStock: number;
  badge?: string;
  features: string[];
  description: string;
  instructions: string;
  image: string;
  gallery: string[];
  variants: Variant[];
  visible: boolean;
  featured: boolean;
};

export type Category = { id: string; name: string; slug: string; visible: boolean };

export type CartLine = { productId: string; variantKey: string; qty: number };

export type OrderStatus =
  | "Pending"
  | "Shipped"
  | "Dispatched"
  | "Handed Over to Delivery Man"
  | "Received";

export type OrderItem = {
  productId: string;
  name: string;
  variant: string;
  price: number;
  quantity: number;
  image: string;
};

export type Order = {
  orderId: string;
  timestamp: string;
  buyer: { name: string; email: string; phone: string; address: string; city: string; note: string };
  items: OrderItem[];
  subtotal: number;
  deliveryCharges: number;
  discountApplied: number;
  advanceDiscount: number;
  totalAmount: number;
  shippingStatus: OrderStatus;
  trackingId: string;
  paymentMethod: string;
  paymentType: "cod" | "advance";
  paymentStatus: "Paid" | "Pending" | "Unpaid";
  couponCode: string;
  speed: "standard" | "express";
  timeline: { status: string; timestamp: string; note: string }[];
};

export type Customer = {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  passwordHash: string;
  joined: string;
  marketing: boolean;
};

export type Coupon = {
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrderValue: number;
  expiresAt: string;
  usageLimit: number;
  timesUsed: number;
  active: boolean;
};

export type Review = {
  id: string;
  productId: string;
  name: string;
  rating: number;
  comment: string;
  date: string;
  approved: boolean;
  featured: boolean;
};

export type Ticket = {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: "Open" | "Answered" | "Closed";
  timestamp: string;
  adminNote: string;
};

export type ReturnReq = {
  id: string;
  orderId: string;
  email: string;
  name: string;
  productTitle: string;
  quantity: number;
  reason: string;
  requestedDate: string;
  returnStatus: "Requested" | "Approved" | "In Transit" | "Inspected" | "Refunded" | "Rejected";
  refundStatus: "Pending" | "Processed" | "Cancelled";
  refundAmount: number;
  adminNotes: string;
};

export type Note = {
  id: string;
  section: string;
  name: string;
  comment: string;
  rating: number;
  createdAt: string;
};

export type HeroSlide = {
  id: string;
  tag: string;
  title: string;
  accent: string;
  desc: string;
  cta: string;
  href: string;
  image: string;
  mobileImage?: string;
  enabled: boolean;
};

export type ThemeId = "lumina" | "noir" | "volt" | "maison" | "sage" | "ink";

export const THEMES: { id: ThemeId; name: string; note: string }[] = [
  { id: "lumina", name: "Lumina", note: "Pearl, blush, morning glass" },
  { id: "noir", name: "Noir", note: "Charcoal and champagne" },
  { id: "volt", name: "Volt", note: "Ink with electric cyan" },
  { id: "maison", name: "Maison", note: "Honey, cream, amber" },
  { id: "sage", name: "Sage", note: "Soft green spa" },
  { id: "ink", name: "Ink", note: "Black and paper white" },
];

export type CityRate = { city: string; fee: number; enabled: boolean };

export type Settings = {
  storeName: string;
  storeType: string;
  tagline: string;
  heroKicker: string;
  currency: string;
  theme: ThemeId;
  showWhatsapp: boolean;
  announcement: string;
  logo: string;
  emailPoster: string;
  seoTitle: string;
  seoDescription: string;
  adminEmail: string;
  adminPasswordHash: string;
  maintenance: { enabled: boolean; headline: string; message: string; until: string };
  cms: { title: string; body: string; stat1: string; stat2: string };
  whatsapp: string;
  whatsappPrefill: string;
  payments: {
    cod: boolean;
    advance: boolean;
    advanceDiscountPercent: number;
    guideTitle: string;
    guide: string;
    jazzcashName: string;
    jazzcashNumber: string;
    easypaisaName: string;
    easypaisaNumber: string;
    bankName: string;
    bankTitle: string;
    bankIban: string;
  };
  shipping: {
    standardFee: number;
    expressFee: number;
    freeOver: number;
    days: string;
    cities: CityRate[];
  };
  promo: {
    active: boolean;
    headline: string;
    text: string;
    code: string;
    endsAt: string;
    cta: string;
  };
};

export type EmailDraft = {
  id: string;
  to: string;
  subject: string;
  body: string;
  createdAt: string;
};

export type ResetCode = { email: string; code: string; exp: number };

export const STORE_TYPES = [
  "Skincare",
  "Beauty",
  "Fashion",
  "Electronics",
  "Jewelry",
  "Home",
  "Grocery",
  "General",
] as const;

export const CATEGORY_IDEAS: Record<string, string[]> = {
  Skincare: ["Serums", "Moisturizers", "Oils", "Cleansers", "Eyes", "Mists", "Masks", "SPF"],
  Beauty: ["Makeup", "Hair", "Fragrance", "Tools", "Sets"],
  Fashion: ["Clothing", "Shoes", "Bags", "Accessories"],
  Electronics: ["Phones", "Laptops", "Audio", "Wearables", "Gaming"],
  Jewelry: ["Rings", "Necklaces", "Earrings", "Bracelets"],
  Home: ["Decor", "Fragrance", "Textiles", "Kitchen"],
  Grocery: ["Pantry", "Fresh", "Drinks", "Household"],
  General: ["Featured", "New", "Essentials", "Gifts"],
};

export const ORDER_STATUSES: OrderStatus[] = [
  "Pending",
  "Shipped",
  "Dispatched",
  "Handed Over to Delivery Man",
  "Received",
];
