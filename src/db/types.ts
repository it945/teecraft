import type { CutId, Item, Size } from "@/lib/design/types";
import type { OrderView, Stage } from "@/lib/orders";
import type { Catalog, Settings, Stock } from "@/lib/shop";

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
  stage: Stage;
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

export type OrderSummary = Pick<Order, "id" | "number" | "status" | "stage" | "totalCents" | "currency" | "createdAt" | "stockShort" | "isSample"> & {
  name: string;
  email: string;
  shirts: number;
};
export type Message = NewMessage & { id: number; answered: boolean; createdAt: Date };

/** The only role with an account. Customers order as guests and have none. */
export type Admin = { id: number; email: string; name: string };

export type CatalogChange = { prices: { id: CutId; priceCents: number }[]; stock: Stock; settings: Omit<Settings, "isSample">; isSample: boolean };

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

  // ---- for the admin
  listOrders(view: OrderView, search: string, page: number): Promise<{ orders: OrderSummary[]; total: number }>;
  setStage(orderId: number, stage: Stage): Promise<void>;
  /** The newest 200, those without an answer first. */
  listMessages(): Promise<Message[]>;
  setAnswered(messageId: number, answered: boolean): Promise<void>;
  saveCatalog(change: CatalogChange): Promise<void>;
  /** What waits for the admin. */
  waiting(): Promise<{ orders: number; messages: number }>;

  hasAdmin(): Promise<boolean>;
  /** Makes the first admin. Answers false when there already is one, even if two requests race. */
  createFirstAdmin(admin: Omit<Admin, "id"> & { passwordHash: string }): Promise<boolean>;
  findAdmin(email: string): Promise<(Admin & { passwordHash: string }) | null>;
  /** Changes the password and signs out every device. */
  setPassword(adminId: number, passwordHash: string): Promise<void>;
  startSession(adminId: number, tokenHash: string, expiresAt: Date): Promise<void>;
  findSession(tokenHash: string): Promise<Admin | null>;
  endSession(tokenHash: string): Promise<void>;
}
