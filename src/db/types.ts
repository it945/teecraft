import type { CutId, Item, Size } from "@/lib/design/types";
import type { Catalog } from "@/lib/shop";

export type OrderStatus = "pending" | "paid" | "cancelled" | "sample";

export type OrderLine = {
  productId: CutId;
  productName: string;
  shirtColor: string;
  size: Size;
  quantity: number;
  unitCents: number;
  designName: string;
  items: Item[];
};

export type Address = { email: string; name: string; street: string; city: string; state: string; zip: string; country: string };

export type NewOrder = {
  address: Address;
  lines: OrderLine[];
  deliveryCents: number;
  currency: string;
  /** Pictures the lines use. They are kept for as long as the order is. */
  uploadIds: string[];
  status: "pending" | "sample";
  isSample: boolean;
};

export type Order = Omit<NewOrder, "status" | "uploadIds"> & {
  id: number;
  /** What the customer sees, such as TC-1001. */
  number: string;
  /** Secret part of the order page's address. */
  token: string;
  status: OrderStatus;
  itemsCents: number;
  totalCents: number;
  stripeSessionId: string | null;
  /** Set when a shirt sold out between checkout and payment. */
  stockShort: boolean;
  createdAt: Date;
  paidAt: Date | null;
};

export type NewMessage = {
  topic: string;
  name: string;
  email: string;
  text: string;
  shirt: { cut: CutId; color: string; size: Size; items: Item[] } | null;
};

export type Upload = { id: string; contentType: string; bytes: Uint8Array };

/**
 * Everything the app may ask of its data. Pages and routes use only this,
 * so the MySQL version and the sample version can never drift apart:
 * tests/shared/data-contract.ts runs the same checks on both.
 */
export interface ShopData {
  readonly source: "mysql" | "sample";
  /** Fails when the data cannot be reached. */
  ping(): Promise<void>;
  getCatalog(): Promise<Catalog>;
  createOrder(order: NewOrder): Promise<Order>;
  getOrderByToken(token: string): Promise<Order | null>;
  getOrderById(id: number): Promise<Order | null>;
  setCheckoutSession(orderId: number, sessionId: string): Promise<void>;
  /** Marks the order paid and takes the shirts out of stock. Safe to call twice. */
  markPaid(orderId: number, paymentId: string | null): Promise<void>;
  /** Only a pending order can be cancelled. */
  markCancelled(orderId: number): Promise<void>;
  saveMessage(message: NewMessage): Promise<number>;
  saveUpload(upload: Upload): Promise<void>;
  getUpload(id: string): Promise<Upload | null>;
  /** True when this order uses this picture. */
  orderHasUpload(token: string, uploadId: string): Promise<boolean>;
  /** Which of these pictures are not on the server. */
  missingUploads(ids: string[]): Promise<string[]>;
}
