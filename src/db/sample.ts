import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ORDERS_PER_PAGE } from "@/lib/orders";
import { SAMPLE_PRODUCTS, SAMPLE_SETTINGS, sampleStock } from "./sample-catalog";
import type { Admin, Message, Order, OrderSummary, ShopData, Upload } from "./types";

type State = {
  products: { id: string; priceCents: number }[];
  settings: typeof SAMPLE_SETTINGS;
  stock: ReturnType<typeof sampleStock>;
  isSample: boolean;
  orders: Order[];
  orderUploads: Record<number, string[]>;
  uploads: Record<string, Upload>;
  messages: Message[];
  admins: (Admin & { passwordHash: string })[];
  sessions: { tokenHash: string; adminId: number; expiresAt: Date }[];
};

const empty = (): State => ({
  products: SAMPLE_PRODUCTS.map(({ id, priceCents }) => ({ id, priceCents })), settings: SAMPLE_SETTINGS, stock: sampleStock(), isSample: true,
  orders: [], orderUploads: {}, uploads: {}, messages: [], admins: [], sessions: [],
});

const write = (_: string, v: unknown) => (v instanceof Uint8Array ? { bytes64: Buffer.from(v).toString("base64") } : v);
const read = (key: string, v: unknown) => {
  if (v && typeof v === "object" && "bytes64" in v) return new Uint8Array(Buffer.from(String(v.bytes64), "base64"));
  return /At$/.test(key) && typeof v === "string" ? new Date(v) : v;
};

/**
 * Sample data for local work and tests. It lives in memory. With a file it also survives
 * a restart, so local orders and the local admin account are still there tomorrow.
 */
export function createSampleData(file?: string): ShopData {
  const s: State = file && existsSync(file) ? { ...empty(), ...JSON.parse(readFileSync(file, "utf8"), read) } : empty();
  const save = () => {
    if (!file) return;
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(s, write));
  };
  const byToken = (token: string) => s.orders.find((o) => o.token === token) ?? null;
  const byId = (id: number) => s.orders.find((o) => o.id === id) ?? null;
  const settled = (o: Order) => o.status === "paid" || o.status === "sample";
  const summary = (o: Order): OrderSummary => ({
    id: o.id, number: o.number, status: o.status, stage: o.stage, totalCents: o.totalCents, currency: o.currency, createdAt: o.createdAt, stockShort: o.stockShort,
    isSample: o.isSample, name: o.address.name, email: o.address.email, shirts: o.lines.reduce((n, l) => n + l.quantity, 0),
  });

  return {
    source: "sample",
    async ping() {},
    async getCatalog() {
      return structuredClone({
        products: SAMPLE_PRODUCTS.map((p) => ({ ...p, priceCents: s.products.find((x) => x.id === p.id)?.priceCents ?? p.priceCents, isSample: s.isSample })),
        stock: s.stock,
        settings: { ...s.settings, isSample: s.isSample },
        source: "sample" as const,
      });
    },
    async createOrder({ uploadIds, ...order }) {
      const id = s.orders.length + 1;
      const itemsCents = order.lines.reduce((n, l) => n + l.unitCents * l.quantity, 0);
      const made: Order = {
        ...structuredClone(order), id, number: `TC-${1000 + id}`, token: randomBytes(16).toString("hex"), stage: "new", itemsCents,
        totalCents: itemsCents + order.deliveryCents, stripeSessionId: null, stockShort: false, createdAt: new Date(), paidAt: null,
      };
      s.orders.push(made);
      s.orderUploads[id] = uploadIds;
      save();
      return structuredClone(made);
    },
    async getOrderByToken(token) {
      return structuredClone(byToken(token));
    },
    async getOrderById(id) {
      return structuredClone(byId(id));
    },
    async setCheckoutSession(orderId, sessionId) {
      const order = byId(orderId);
      if (order) order.stripeSessionId = sessionId;
      save();
    },
    async markPaid(orderId) {
      const order = byId(orderId);
      if (!order || order.status === "paid") return;
      order.status = "paid";
      order.paidAt = new Date();
      for (const line of order.lines) {
        const left = s.stock[line.productId][line.size] - line.quantity;
        if (left < 0) order.stockShort = true;
        s.stock[line.productId][line.size] = Math.max(0, left);
      }
      save();
    },
    async markCancelled(orderId) {
      const order = byId(orderId);
      if (order?.status === "pending") order.status = "cancelled";
      save();
    },
    async saveMessage(message) {
      const id = s.messages.length + 1;
      s.messages.push({ ...structuredClone(message), id, answered: false, createdAt: new Date() });
      save();
      return id;
    },
    async saveUpload(upload) {
      s.uploads[upload.id] ??= upload;
      save();
    },
    async getUpload(id) {
      return s.uploads[id] ?? null;
    },
    async orderHasUpload(token, uploadId) {
      const order = byToken(token);
      return !!order && (s.orderUploads[order.id] ?? []).includes(uploadId);
    },
    async missingUploads(ids) {
      return ids.filter((id) => !s.uploads[id]);
    },

    async listOrders(view, search, page) {
      const q = search.trim().toLowerCase();
      const number = /^(?:tc-?)?(\d+)$/.exec(q)?.[1];
      const found = s.orders
        .filter((o) => (view === "all" ? true : view === "unpaid" ? !settled(o) : settled(o) && (o.stage === "sent") === (view === "sent")))
        .filter((o) => !q || o.address.name.toLowerCase().includes(q) || o.address.email.toLowerCase().includes(q) || o.id === Number(number) - 1000)
        .reverse();
      const from = ORDERS_PER_PAGE * (Math.max(1, Math.trunc(page) || 1) - 1);
      return structuredClone({ total: found.length, orders: found.slice(from, from + ORDERS_PER_PAGE).map(summary) });
    },
    async setStage(orderId, stage) {
      const order = byId(orderId);
      if (order && settled(order)) order.stage = stage;
      save();
    },
    async listMessages() {
      return structuredClone([...s.messages].sort((a, b) => Number(a.answered) - Number(b.answered) || b.id - a.id).slice(0, 200));
    },
    async setAnswered(messageId, answered) {
      const message = s.messages.find((m) => m.id === messageId);
      if (message) message.answered = answered;
      save();
    },
    async saveCatalog(change) {
      s.products = structuredClone(change.prices);
      s.stock = structuredClone(change.stock);
      s.settings = { ...change.settings, isSample: change.isSample };
      s.isSample = change.isSample;
      save();
    },
    async waiting() {
      return { orders: s.orders.filter((o) => settled(o) && o.stage !== "sent").length, messages: s.messages.filter((m) => !m.answered).length };
    },
    async hasAdmin() {
      return s.admins.length > 0;
    },
    async createFirstAdmin(admin) {
      if (s.admins.length) return false;
      s.admins.push({ ...admin, id: 1 });
      save();
      return true;
    },
    async findAdmin(email) {
      return structuredClone(s.admins.find((a) => a.email.toLowerCase() === email.toLowerCase()) ?? null);
    },
    async setPassword(adminId, passwordHash) {
      const admin = s.admins.find((a) => a.id === adminId);
      if (admin) admin.passwordHash = passwordHash;
      s.sessions = s.sessions.filter((x) => x.adminId !== adminId);
      save();
    },
    async startSession(adminId, tokenHash, expiresAt) {
      s.sessions = [...s.sessions.filter((x) => x.expiresAt > new Date()), { tokenHash, adminId, expiresAt }];
      save();
    },
    async findSession(tokenHash) {
      const session = s.sessions.find((x) => x.tokenHash === tokenHash && x.expiresAt > new Date());
      const admin = session && s.admins.find((a) => a.id === session.adminId);
      return admin ? { id: admin.id, email: admin.email, name: admin.name } : null;
    },
    async endSession(tokenHash) {
      s.sessions = s.sessions.filter((x) => x.tokenHash !== tokenHash);
      save();
    },
  };
}
