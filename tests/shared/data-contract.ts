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

  it("answers a ping", async () => {
    await expect(data.ping()).resolves.toBeUndefined();
  });
}
