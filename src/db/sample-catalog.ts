import { CUT_IDS, SIZES, type CutId, type Size } from "@/lib/design/types";
import type { Product, Settings, Stock } from "@/lib/shop";

/**
 * Sample shop data. Every figure here is a placeholder from the design, not a fact
 * from the owner. It fills an empty database once, marked is_sample, and the shop
 * refuses live payments until the owner has replaced it.
 */
const product = (id: CutId, name: string, dollars: number): Product => ({ id, name, priceCents: dollars * 100, isSample: true });

export const SAMPLE_PRODUCTS: readonly Product[] = [
  product("regular-tee", "Regular Tee", 24),
  product("down-shoulder-tee", "Down Shoulder Tee", 32),
  product("tank-top", "Tank Top", 22),
  product("nba-tee", "NBA Tee", 34),
  product("football-tee", "Football Tee", 34),
];

export const SAMPLE_SETTINGS: Settings = {
  currency: "USD",
  deliveryCents: 500,
  deliveryMinDays: 3,
  deliveryMaxDays: 5,
  returnsDays: 30,
  backPrintCents: 400,
  isSample: true,
};

const PER_SIZE: Record<Size, number> = { S: 9, M: 12, L: 4, XL: 7, XXL: 0 };

export const sampleStock = (): Stock =>
  Object.fromEntries(CUT_IDS.map((id) => [id, Object.fromEntries(SIZES.map((s) => [s, PER_SIZE[s]]))])) as Stock;
