import { hasBackPrint } from "./design/items";
import type { CutId, Item, Size } from "./design/types";

/** What the shop sells and on which terms. Amounts are in cents. */
export type Product = { id: CutId; name: string; priceCents: number; isSample: boolean };
export type Settings = {
  currency: string;
  deliveryCents: number;
  deliveryMinDays: number;
  deliveryMaxDays: number;
  returnsDays: number;
  backPrintCents: number;
  isSample: boolean;
};
export type Stock = Record<CutId, Record<Size, number>>;
export type Catalog = { products: Product[]; stock: Stock; settings: Settings; source: "mysql" | "sample" };

/** The most shirts of one kind in one order line, whatever the stock. */
export const MAX_QUANTITY = 50;

export const money = (cents: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);

export const productOf = (catalog: Catalog, id: CutId): Product => {
  const product = catalog.products.find((p) => p.id === id);
  if (!product) throw new Error(`Product ${id} is not in the catalog`);
  return product;
};

/** Price of one shirt: the cut, plus the print on the back if there is one. */
export const unitPrice = (catalog: Catalog, cut: CutId, items: readonly Pick<Item, "side">[]) =>
  productOf(catalog, cut).priceCents + (hasBackPrint(items) ? catalog.settings.backPrintCents : 0);

export const inStock = (catalog: Catalog, cut: CutId, size: Size) => catalog.stock[cut]?.[size] ?? 0;

/** True while any price or term is a placeholder. Such a shop must never take real money. */
export const isSampleShop = (catalog: Catalog) => catalog.settings.isSample || catalog.products.some((p) => p.isSample);

export const deliveryTime = (s: Settings) => `${s.deliveryMinDays} to ${s.deliveryMaxDays} days`;

/** Sizes measured flat, in centimetres. Sample figures for the Regular Tee. */
export const SIZE_TABLE: readonly { size: Size; chest: number; length: number }[] = [
  { size: "S", chest: 46, length: 68 },
  { size: "M", chest: 51, length: 71 },
  { size: "L", chest: 56, length: 74 },
  { size: "XL", chest: 61, length: 76 },
  { size: "XXL", chest: 66, length: 79 },
];
