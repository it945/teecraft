import "server-only";
import { createMysqlData } from "./mysql";
import { createSampleData } from "./sample";
import type { ShopData } from "./types";

export type * from "./types";

/**
 * The only door to the data. With DATABASE_URL it is MySQL. Without it, local work
 * uses sample data in memory; a live site without it stops with a clear message.
 */
export function chooseData(env: Record<string, string | undefined>): ShopData {
  if (env.DATABASE_URL) return createMysqlData(env.DATABASE_URL);
  if (env.NODE_ENV !== "production" || env.DATA_SOURCE === "sample") return createSampleData(env.NODE_ENV === "development" ? ".data/sample.json" : undefined);
  throw new Error("DATABASE_URL is not set. Add it in Hostinger under Environment variables. See docs/hostinger.md.");
}

// One copy per server, also while Next.js reloads the code during local work.
const kept = globalThis as typeof globalThis & { teecraftData?: ShopData };

export function db(): ShopData {
  return (kept.teecraftData ??= chooseData(process.env));
}
