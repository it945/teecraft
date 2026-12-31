import { randomUUID } from "node:crypto";
import { beforeEach, expect, it } from "vitest";
import type { NewOrder, ShopData } from "@/db/types";
import { RIDGE } from "@/lib/design/prints";

export const anOrder = (change: Partial<NewOrder> = {}): NewOrder => ({
  address: { email: "name@example.com", name: "Your Name", street: "123 Example St", city: "Redmond", state: "WA", zip: "98052", country: "US" },
  lines: [{ productId: "regular-tee", productName: "Regular Tee", shirtColor: "#154638", size: "M", quantity: 2, unitCents: 2400, designName: "Ridge and lake", items: RIDGE.items }],
  deliveryCents: 500,
  currency: "USD",
  uploadIds: [],
  status: "pending",
  isSample: true,
  ...change,
});

const stockOfM = async (data: ShopData) => (await data.getCatalog()).stock["regular-tee"].M;

/** What every version of the data must do. The sample data and MySQL both pass the same list. */
export function dataContract(fresh: () => Promise<ShopData>) {
  let data: ShopData;
  beforeEach(async () => {
    data = await fresh();
  });

  it("starts with five sample products, their stock and the terms", async () => {
    const catalog = await data.getCatalog();
    expect(catalog.products.map((p) => p.name)).toEqual(["Regular Tee", "Down Shoulder Tee", "Tank Top", "NBA Tee", "Football Tee"]);
    expect(catalog.products.every((p) => p.isSample)).toBe(true);
    expect(catalog.stock["regular-tee"]).toEqual({ S: 9, M: 12, L: 4, XL: 7, XXL: 0 });
    expect(catalog.settings).toMatchObject({ currency: "USD", deliveryCents: 500, backPrintCents: 400, isSample: true });
  });

  it("saves an order and gives it back unchanged", async () => {
    const made = await data.createOrder(anOrder());
    expect(made.number).toMatch(/^TC-\d{4,}$/);
    expect(made.token).toMatch(/^[a-f0-9]{32}$/);
    expect(made).toMatchObject({ itemsCents: 4800, totalCents: 5300, status: "pending", paidAt: null });
    const read = await data.getOrderByToken(made.token);
    expect(read).toEqual(made);
    expect(read?.lines[0].items).toEqual(RIDGE.items);
  });

  it("keeps names and words in any alphabet", async () => {
    const lines = [{ ...anOrder().lines[0], items: [{ id: 1, type: "words" as const, side: "front" as const, text: "Šárka 雪 🙂", x: 150, y: 150, w: 200, r: 0, font: "Anton", shape: "line" as const, fill: "#ffffff", ink2: "#d8b24a" }] }];
    const made = await data.createOrder(anOrder({ lines, address: { ...anOrder().address, name: "Šárka Nováková 雪" } }));
    const read = await data.getOrderById(made.id);
    expect(read?.address.name).toBe("Šárka Nováková 雪");
    expect(read?.lines[0].items[0]).toMatchObject({ text: "Šárka 雪 🙂" });
  });

  it("finds nothing for an unknown order", async () => {
    expect(await data.getOrderByToken("0".repeat(32))).toBeNull();
    expect(await data.getOrderById(999_999)).toBeNull();
  });

  it("takes stock once, however often a payment is reported", async () => {
    const before = await stockOfM(data);
    const { id } = await data.createOrder(anOrder());
    expect(await stockOfM(data)).toBe(before);
    await data.markPaid(id, "pi_1");
    await data.markPaid(id, "pi_1");
    expect(await stockOfM(data)).toBe(before - 2);
    const order = await data.getOrderById(id);
    expect(order).toMatchObject({ status: "paid", stockShort: false });
    expect(order?.paidAt).toBeInstanceOf(Date);
  });

  it("takes stock once when several reports arrive together", async () => {
    const before = await stockOfM(data);
    const { id } = await data.createOrder(anOrder());
    await Promise.all([data.markPaid(id, "pi_1"), data.markPaid(id, "pi_1"), data.markPaid(id, "pi_1")]);
    expect(await stockOfM(data)).toBe(before - 2);
  });

  it("never goes below zero, and marks an order that came too late", async () => {
    const lines = [{ ...anOrder().lines[0], quantity: 50 }];
    const { id } = await data.createOrder(anOrder({ lines }));
    await data.markPaid(id, null);
    expect(await stockOfM(data)).toBe(0);
    expect(await data.getOrderById(id)).toMatchObject({ status: "paid", stockShort: true });
  });

  it("cancels only an order that is waiting", async () => {
    const waiting = await data.createOrder(anOrder());
    await data.markCancelled(waiting.id);
    expect((await data.getOrderById(waiting.id))?.status).toBe("cancelled");
    const paid = await data.createOrder(anOrder());
    await data.markPaid(paid.id, "pi_2");
    await data.markCancelled(paid.id);
    expect((await data.getOrderById(paid.id))?.status).toBe("paid");
  });

  it("remembers the Stripe session", async () => {
    const { id } = await data.createOrder(anOrder());
    await data.setCheckoutSession(id, "cs_test_1");
    expect((await data.getOrderById(id))?.stripeSessionId).toBe("cs_test_1");
  });

  it("keeps a large picture whole, and shows it only through its order", async () => {
    const id = randomUUID();
    const bytes = new Uint8Array(1_700_000).map((_, i) => i % 251);
    expect(await data.missingUploads([id])).toEqual([id]);
    await data.saveUpload({ id, contentType: "image/png", bytes });
    await data.saveUpload({ id, contentType: "image/png", bytes: new Uint8Array([1]) });
    expect(await data.missingUploads([id])).toEqual([]);
    const read = await data.getUpload(id);
    expect(read?.contentType).toBe("image/png");
    expect(Buffer.compare(Buffer.from(read?.bytes ?? []), Buffer.from(bytes))).toBe(0);
    const order = await data.createOrder(anOrder({ uploadIds: [id] }));
    const other = await data.createOrder(anOrder());
    expect(await data.orderHasUpload(order.token, id)).toBe(true);
    expect(await data.orderHasUpload(other.token, id)).toBe(false);
    expect(await data.getUpload(randomUUID())).toBeNull();
  });

  it("saves messages, with and without a shirt", async () => {
    const message = { topic: "design", name: "Your Name", email: "name@example.com", text: "Will thin lines print well?", shirt: null };
    const first = await data.saveMessage(message);
    const second = await data.saveMessage({ ...message, shirt: { cut: "regular-tee", color: "#154638", size: "M", items: RIDGE.items } });
    expect(second).toBeGreaterThan(first);
  });

  it("lists orders for the admin: what to do, what is sent, what was never paid", async () => {
    const paid = await data.createOrder(anOrder({ address: { ...anOrder().address, name: "Ada 100% Example", email: "ada@example.com" } }));
    await data.markPaid(paid.id, "pi_1");
    const waiting = await data.createOrder(anOrder());
    const numbers = async (view: "open" | "sent" | "unpaid" | "all", q = "") => (await data.listOrders(view, q, 1)).orders.map((o) => o.number);
    expect(await numbers("open")).toEqual([paid.number]);
    expect(await numbers("unpaid")).toEqual([waiting.number]);
    expect(await numbers("all")).toEqual([waiting.number, paid.number]);
    expect((await data.listOrders("open", "", 1)).orders[0]).toMatchObject({ name: "Ada 100% Example", shirts: 2, totalCents: 5300, stage: "new" });
    // By number, name and email. A percent sign is a character here, not a wildcard.
    expect(await numbers("all", paid.number.toLowerCase())).toEqual([paid.number]);
    expect(await numbers("all", "ada@")).toEqual([paid.number]);
    expect(await numbers("all", "100%")).toEqual([paid.number]);
    expect(await numbers("all", "%")).toEqual([paid.number]);
    expect(await numbers("all", "nobody")).toEqual([]);
    expect(await data.waiting()).toMatchObject({ orders: 1 });
    await data.setStage(paid.id, "sent");
    await data.setStage(waiting.id, "sent"); // not paid, so it cannot be sent
    expect(await numbers("sent")).toEqual([paid.number]);
    expect((await data.getOrderById(waiting.id))?.stage).toBe("new");
    expect(await data.waiting()).toMatchObject({ orders: 0 });
  });

  it("shows 25 orders on a page", async () => {
    for (let i = 0; i < 27; i++) await data.createOrder(anOrder({ status: "sample" }));
    const first = await data.listOrders("open", "", 1);
    const second = await data.listOrders("open", "", 2);
    expect([first.total, first.orders.length, second.orders.length]).toEqual([27, 25, 2]);
    expect(new Set([...first.orders, ...second.orders].map((o) => o.id)).size).toBe(27);
  });

  it("keeps messages until they are answered", async () => {
    const message = { topic: "design", name: "Your Name", email: "name@example.com", text: "First", shirt: { cut: "regular-tee" as const, color: "#154638", size: "M" as const, items: RIDGE.items } };
    const first = await data.saveMessage(message);
    await data.saveMessage({ ...message, text: "Second", shirt: null });
    expect((await data.listMessages()).map((m) => m.text)).toEqual(["Second", "First"]);
    expect((await data.listMessages())[1]).toMatchObject({ ...message, answered: false });
    await data.setAnswered((await data.listMessages())[0].id, true);
    expect((await data.listMessages()).map((m) => [m.id === first, m.answered])).toEqual([[true, false], [false, true]]);
    expect(await data.waiting()).toMatchObject({ messages: 1 });
  });

  it("takes new prices, stock and terms from the admin", async () => {
    const { products, stock, settings } = await data.getCatalog();
    stock["tank-top"].XXL = 3;
    await data.saveCatalog({ prices: products.map((p) => ({ id: p.id, priceCents: p.priceCents + 100 })), stock, settings: { ...settings, deliveryCents: 700 }, isSample: false });
    const now = await data.getCatalog();
    expect(now.products[0]).toMatchObject({ priceCents: 2500, isSample: false });
    expect(now.stock["tank-top"]).toMatchObject({ XXL: 3, M: 12 });
    expect(now.settings).toMatchObject({ deliveryCents: 700, returnsDays: 30, isSample: false });
  });

  it("has one first admin, also when two setups race", async () => {
    expect(await data.hasAdmin()).toBe(false);
    const made = await Promise.all(["a@example.com", "b@example.com"].map((email) => data.createFirstAdmin({ email, name: "Owner", passwordHash: "x" })));
    expect(made.filter(Boolean)).toHaveLength(1);
    expect(await data.hasAdmin()).toBe(true);
  });

  it("knows an admin by the session, until it ends or runs out", async () => {
    await data.createFirstAdmin({ email: "owner@example.com", name: "Owner", passwordHash: "one" });
    const admin = await data.findAdmin("owner@example.com");
    if (!admin) throw new Error("The admin is missing");
    const later = new Date(Date.now() + 3_600_000);
    const key = (c: string) => c.repeat(64);
    await data.startSession(admin.id, key("a"), later);
    await data.startSession(admin.id, key("b"), later);
    await data.startSession(admin.id, key("c"), new Date(Date.now() - 60_000));
    expect(await data.findSession(key("a"))).toEqual({ id: admin.id, email: "owner@example.com", name: "Owner" });
    expect(await data.findSession(key("c"))).toBeNull();
    expect(await data.findSession(key("d"))).toBeNull();
    await data.endSession(key("a"));
    expect(await data.findSession(key("a"))).toBeNull();
    expect(await data.findSession(key("b"))).not.toBeNull();
    await data.setPassword(admin.id, "two");
    expect(await data.findSession(key("b"))).toBeNull();
    expect((await data.findAdmin("owner@example.com"))?.passwordHash).toBe("two");
  });

  it("answers a ping", async () => {
    await expect(data.ping()).resolves.toBeUndefined();
  });
}
