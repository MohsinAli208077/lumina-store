import { createServerFn } from "@tanstack/react-start";
import type { Snapshot } from "@/lib/store";
import type { Order, ReturnReq, Review, Ticket } from "@/lib/types";

export const loadPublicCatalog = createServerFn({ method: "GET" }).handler(async () => {
  const { readPublic } = await import("./catalog.server");
  return readPublic();
});

export const loadAdminCatalog = createServerFn({ method: "GET" }).handler(async () => {
  const { readAdmin } = await import("./catalog.server");
  return readAdmin();
});

export const loginDesk = createServerFn({ method: "POST" })
  .validator((data: { email: string; password: string }) => data)
  .handler(async ({ data }) => {
    const { loginDesk: signIn } = await import("./catalog.server");
    return signIn(data.email, data.password);
  });

export const logoutDesk = createServerFn({ method: "POST" }).handler(async () => {
  const { logoutDesk: signOut } = await import("./catalog.server");
  signOut();
  return { ok: true as const };
});

export const saveAdminCatalog = createServerFn({ method: "POST" })
  .validator((data: Snapshot) => data)
  .handler(async ({ data }) => {
    const { saveAdmin } = await import("./catalog.server");
    return saveAdmin(data);
  });

export const sendCampaign = createServerFn({ method: "POST" })
  .validator((data: { subject: string; body: string }) => data)
  .handler(async ({ data }) => {
    const { sendCampaignMail } = await import("./catalog.server");
    return sendCampaignMail(data.subject, data.body);
  });

export const placeOrderRemote = createServerFn({ method: "POST" })
  .validator(
    (data: {
      buyer: Order["buyer"];
      speed: "standard" | "express";
      paymentType: "cod" | "advance";
      couponCode: string;
      lines: { productId: string; variantKey: string; qty: number }[];
    }) => data,
  )
  .handler(async ({ data }) => {
    const { placeOrder } = await import("./catalog.server");
    return placeOrder(data);
  });

export const addReviewRemote = createServerFn({ method: "POST" })
  .validator((data: Review) => data)
  .handler(async ({ data }) => {
    const { addReview } = await import("./catalog.server");
    return addReview(data);
  });

export const addTicketRemote = createServerFn({ method: "POST" })
  .validator((data: Ticket) => data)
  .handler(async ({ data }) => {
    const { addTicket } = await import("./catalog.server");
    return addTicket(data);
  });

export const addReturnRemote = createServerFn({ method: "POST" })
  .validator((data: ReturnReq) => data)
  .handler(async ({ data }) => {
    const { addReturn } = await import("./catalog.server");
    return addReturn(data);
  });

export const registerRemote = createServerFn({ method: "POST" })
  .validator(
    (data: { name: string; email: string; phone: string; address: string; city: string; password: string; marketing: boolean }) =>
      data,
  )
  .handler(async ({ data }) => {
    const { registerCustomer } = await import("./catalog.server");
    return registerCustomer(data);
  });

export const loginRemote = createServerFn({ method: "POST" })
  .validator((data: { email: string; password: string }) => data)
  .handler(async ({ data }) => {
    const { loginCustomer } = await import("./catalog.server");
    return loginCustomer(data.email, data.password);
  });

export const resetPasswordRemote = createServerFn({ method: "POST" })
  .validator((data: { email: string; password: string; code: string }) => data)
  .handler(async ({ data }) => {
    const { setCustomerPassword } = await import("./catalog.server");
    return setCustomerPassword(data.email, data.password, data.code);
  });

export const requestResetRemote = createServerFn({ method: "POST" })
  .validator((data: { email: string }) => data)
  .handler(async ({ data }) => {
    const { requestPasswordReset } = await import("./catalog.server");
    return requestPasswordReset(data.email);
  });

export const logoutCustomerRemote = createServerFn({ method: "POST" }).handler(async () => {
  const { logoutCustomerSession } = await import("./catalog.server");
  logoutCustomerSession();
  return { ok: true as const };
});

export const sessionRemote = createServerFn({ method: "GET" }).handler(async () => {
  const { mySession } = await import("./catalog.server");
  return mySession();
});

export const trackRemote = createServerFn({ method: "POST" })
  .validator((data: { orderId: string; email: string }) => data)
  .handler(async ({ data }) => {
    const { trackOrder } = await import("./catalog.server");
    return trackOrder(data.orderId, data.email);
  });
