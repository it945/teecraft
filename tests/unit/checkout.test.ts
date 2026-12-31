import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSampleData } from "@/db/sample";
import type { ShopData } from "@/db/types";
import { RIDGE } from "@/lib/design/prints";
import type { WordsItem } from "@/lib/design/types";
import { siteUrl } from "@/server/http";
import { pictureKind } from "@/server/images";
import { checkoutSchema, orderForPage, settle, startCheckout, type CheckoutRequest } from "@/server/orders";
import { allowed } from "@/server/rate-limit";
import { checkoutParams, isLiveKey } from "@/server/stripe";

const form = { mail: "name@example.com", name: "Your Name", street: "123 Example St", city: "Redmond", state: "WA", zip: "98052" };
const line = { cut: "regular-tee" as const, shirt: "#154638", size: "M" as const, qty: 1, items: RIDGE.items, design: "Ridge and lake" };
const request = (change: Partial<CheckoutRequest> = {}): CheckoutRequest => ({ form, lines: [line], ...change });
const site = "https://shop.example.com";
const back: WordsItem = { id: 9, type: "words", side: "back", text: "7", x: 150, y: 150, w: 100, r: 0, font: "Graduate", shape: "line", fill: "#ffffff", ink2: "#d8b24a" };

function fakeStripe(paid: "paid" | "unpaid" = "unpaid") {
  const create = vi.fn(async (params: Stripe.Checkout.SessionCreateParams) => ({ id: "cs_test_1", url: "https://checkout.stripe.com/c/1", params }));
  const retrieve = vi.fn(async (id: string) => ({ id, metadata: { order_id: "1" }, payment_status: paid, payment_intent: "pi_1" }));
  return { create, retrieve, client: { checkout: { sessions: { create, retrieve } } } as unknown as Pick<Stripe, "checkout"> };
}

let data: ShopData;
beforeEach(() => {
  data = createSampleData();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
/** The sample data, as if the owner had connected a real database with real prices. */
const real = (): ShopData => ({
  ...data,
  source: "mysql",
  async getCatalog() {
    const c = await data.getCatalog();
    return { ...c, source: "mysql", products: c.products.map((p) => ({ ...p, isSample: false })), settings: { ...c.settings, isSample: false } };
  },
});

describe("placing an order", () => {
  it("works without Stripe on sample data, and says it is a sample", async () => {
    const r = await startCheckout(request(), { data, stripe: null, liveKey: false, site });
    if (!r.ok) throw new Error(r.error);
    expect(r.order).toMatchObject({ status: "sample", totalCents: 2900, isSample: true });
    expect(r.url).toBe(`${site}/order/${r.order.token}`);
  });

  it("works out the price itself, with four dollars for a print on the back", async () => {
    const cheap = { ...line, items: [...RIDGE.items, back], qty: 2, unitCents: 1, total: 1 };
    const parsed = checkoutSchema.parse({ form, lines: [cheap] });
    const r = await startCheckout(parsed, { data, stripe: null, liveKey: false, site });
    expect(r.ok && r.order.totalCents).toBe(2 * 2800 + 500);
  });

  it("sends the customer to Stripe with the right amounts", async () => {
    const { client, create } = fakeStripe();
    const r = await startCheckout(request({ lines: [{ ...line, qty: 3 }] }), { data: real(), stripe: client, liveKey: true, site });
    expect(r).toMatchObject({ ok: true, url: "https://checkout.stripe.com/c/1" });
    const params = create.mock.calls[0][0];
    const total = params.line_items?.reduce((n, l) => n + (l.quantity ?? 0) * (l.price_data?.unit_amount ?? 0), 0);
    expect(total).toBe(3 * 2400 + 500);
    expect(params.success_url).toMatch(/^https:\/\/shop\.example\.com\/order\/[a-f0-9]{32}$/);
    expect(params.customer_email).toBe("name@example.com");
    if (r.ok) expect((await data.getOrderById(r.order.id))?.stripeSessionId).toBe("cs_test_1");
  });

  it("refuses real money while the prices are samples", async () => {
    const { client, create } = fakeStripe();
    expect(await startCheckout(request(), { data, stripe: client, liveKey: true, site })).toMatchObject({ ok: false, status: 503 });
    expect(create).not.toHaveBeenCalled();
  });

  it("refuses orders on a live site without Stripe", async () => {
    expect(await startCheckout(request(), { data: real(), stripe: null, liveKey: false, site })).toMatchObject({ ok: false, status: 503 });
  });

  it("names the fields that need another look", async () => {
    const r = await startCheckout(request({ form: { ...form, mail: "name@example", zip: "12" } }), { data, stripe: null, liveKey: false, site });
    expect(r).toMatchObject({ ok: false, status: 400, fields: { mail: expect.stringContaining("unfinished"), zip: expect.stringContaining("five digits") } });
  });

  it("counts the same shirt over the whole cart", async () => {
    const r = await startCheckout(request({ lines: [{ ...line, size: "L", qty: 3 }, { ...line, size: "L", qty: 2, shirt: "#fbfdfc" }] }), { data, stripe: null, liveKey: false, site });
    expect(r).toMatchObject({ ok: false, status: 409, error: expect.stringContaining("Only 4") });
    expect(await startCheckout(request({ lines: [{ ...line, size: "XXL" }] }), { data, stripe: null, liveKey: false, site })).toMatchObject({ status: 409, error: expect.stringContaining("sold out") });
  });

  it("does not take an order whose picture never arrived", async () => {
    const items = [{ id: 1, type: "picture" as const, side: "front" as const, key: "0b0e7a52-6d0f-4a55-9a55-0d8d8c1f0a11", nw: 10, nh: 10, x: 1, y: 1, w: 50, r: 0, fx: "none" as const, nobg: false, crop: "whole" as const, fill: "#ffffff" }];
    expect(await startCheckout(request({ lines: [{ ...line, items }] }), { data, stripe: null, liveKey: false, site })).toMatchObject({ status: 409, error: expect.stringContaining("picture") });
  });
});

describe("what Stripe reports", () => {
  const session = (change = {}) => ({ id: "cs_test_1", metadata: { order_id: "1" }, payment_status: "paid" as const, payment_intent: "pi_1", ...change });
  beforeEach(async () => {
    await startCheckout(request(), { data: { ...data, source: "mysql" }, stripe: fakeStripe().client, liveKey: false, site });
  });
  const status = async () => (await data.getOrderById(1))?.status;

  it("marks the order paid", async () => {
    await settle(data, session());
    expect(await status()).toBe("paid");
  });
  it("ignores a session that belongs to another order", async () => {
    await settle(data, session({ id: "cs_test_other" }));
    expect(await status()).toBe("pending");
  });
  it("ignores a session without an order", async () => {
    await expect(settle(data, session({ metadata: {} }))).resolves.toBeUndefined();
    await expect(settle(data, session({ metadata: { order_id: "77" } }))).resolves.toBeUndefined();
  });
  it("cancels an expired order, but never a paid one", async () => {
    await settle(data, session({ payment_status: "unpaid" }), true);
    expect(await status()).toBe("cancelled");
    await settle(data, session());
    await settle(data, session({ payment_status: "unpaid" }), true);
    expect(await status()).toBe("paid");
  });
  it("asks Stripe itself when the customer is back before the message", async () => {
    const token = (await data.getOrderById(1))?.token ?? "";
    const { client, retrieve } = fakeStripe("paid");
    expect((await orderForPage(token, data, client))?.status).toBe("paid");
    await orderForPage(token, data, client);
    expect(retrieve).toHaveBeenCalledTimes(1);
  });
  it("shows no order for a guessed address", async () => {
    expect(await orderForPage("1", data, null)).toBeNull();
    expect(await orderForPage("not-a-real-address", data, null)).toBeNull();
  });
});

describe("the webhook address", () => {
  const secret = "whsec_test_only";
  const send = async (payload: object, sign = secret) => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_only");
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", secret);
    const { POST } = await import("@/app/api/stripe/webhook/route");
    const body = JSON.stringify(payload);
    const header = new Stripe("sk_test_only").webhooks.generateTestHeaderString({ payload: body, secret: sign });
    return POST(new Request("http://localhost/api/stripe/webhook", { method: "POST", body, headers: { "stripe-signature": header } }));
  };
  it("accepts a message Stripe signed", async () => {
    expect((await send({ id: "evt_1", object: "event", type: "checkout.session.completed", data: { object: { id: "cs_1", metadata: {}, payment_status: "paid" } } })).status).toBe(200);
  });
  it("refuses a message signed by someone else", async () => {
    expect((await send({ id: "evt_1", object: "event", type: "checkout.session.completed" }, "whsec_wrong")).status).toBe(400);
  });
});

describe("guards", () => {
  it("knows a live key", () => {
    expect(isLiveKey("sk_live_x")).toBe(true);
    expect(isLiveKey("rk_live_x")).toBe(true);
    expect(isLiveKey("sk_test_x")).toBe(false);
  });
  it("leaves delivery out when it is free", async () => {
    const r = await startCheckout(request(), { data, stripe: null, liveKey: false, site });
    if (!r.ok) throw new Error(r.error);
    expect(checkoutParams({ ...r.order, deliveryCents: 0 }, site, "3 to 5 days").line_items).toHaveLength(1);
  });
  it("takes the public address from the settings, never from the visitor", () => {
    const r = new Request("http://other.example/api");
    expect(siteUrl(r, { SITE_URL: "https://shop.example.com/" })).toBe("https://shop.example.com");
    expect(() => siteUrl(r, { NODE_ENV: "production" })).toThrow(/SITE_URL/);
  });
  it("reads the kind of picture from its bytes", () => {
    expect(pictureKind(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(pictureKind(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });
  it("slows down one visitor, not the others", () => {
    const from = (ip: string) => new Request("http://x/", { headers: { "x-forwarded-for": ip } });
    expect([1, 2, 3].map(() => allowed(from("1.1.1.1"), "t", 2, 1, 1000))).toEqual([true, true, false]);
    expect(allowed(from("2.2.2.2"), "t", 2, 1, 1000)).toBe(true);
    expect(allowed(from("1.1.1.1"), "t", 2, 1, 1000 + 61_000)).toBe(true);
  });
});
