import { randomBytes } from "node:crypto";
import { SAMPLE_PRODUCTS, SAMPLE_SETTINGS, sampleStock } from "./sample-catalog";
import type { NewMessage, Order, ShopData, Upload } from "./types";

/** Keeps everything in memory. For local work and tests: a restart starts clean. */
export function createSampleData(): ShopData {
  const stock = sampleStock();
  const orders = new Map<number, Order>();
  const orderUploads = new Map<number, string[]>();
  const uploads = new Map<string, Upload>();
  const messages: NewMessage[] = [];

  const byToken = (token: string) => [...orders.values()].find((o) => o.token === token) ?? null;

  return {
    source: "sample",
    async ping() {},
    async getCatalog() {
      return structuredClone({ products: [...SAMPLE_PRODUCTS], stock, settings: SAMPLE_SETTINGS, source: "sample" as const });
    },
    async createOrder({ uploadIds, ...order }) {
      const id = orders.size + 1;
      const itemsCents = order.lines.reduce((n, l) => n + l.unitCents * l.quantity, 0);
      const made: Order = {
        ...structuredClone(order),
        id,
        number: `TC-${1000 + id}`,
        token: randomBytes(16).toString("hex"),
        itemsCents,
        totalCents: itemsCents + order.deliveryCents,
        stripeSessionId: null,
        stockShort: false,
        createdAt: new Date(),
        paidAt: null,
      };
      orders.set(id, made);
      orderUploads.set(id, uploadIds);
      return structuredClone(made);
    },
    async getOrderByToken(token) {
      return structuredClone(byToken(token));
    },
    async getOrderById(id) {
      return structuredClone(orders.get(id) ?? null);
    },
    async setCheckoutSession(orderId, sessionId) {
      const order = orders.get(orderId);
      if (order) order.stripeSessionId = sessionId;
    },
    async markPaid(orderId) {
      const order = orders.get(orderId);
      if (!order || order.status === "paid") return;
      order.status = "paid";
      order.paidAt = new Date();
      for (const line of order.lines) {
        const left = stock[line.productId][line.size] - line.quantity;
        if (left < 0) order.stockShort = true;
        stock[line.productId][line.size] = Math.max(0, left);
      }
    },
    async markCancelled(orderId) {
      const order = orders.get(orderId);
      if (order?.status === "pending") order.status = "cancelled";
    },
    async saveMessage(message) {
      return messages.push(structuredClone(message));
    },
    async saveUpload(upload) {
      if (!uploads.has(upload.id)) uploads.set(upload.id, upload);
    },
    async getUpload(id) {
      return uploads.get(id) ?? null;
    },
    async orderHasUpload(token, uploadId) {
      const order = byToken(token);
      return !!order && (orderUploads.get(order.id) ?? []).includes(uploadId);
    },
    async missingUploads(ids) {
      return ids.filter((id) => !uploads.has(id));
    },
  };
}
