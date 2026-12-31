import type { MetadataRoute } from "next";
import { db } from "@/db";
import { isSampleShop } from "@/lib/shop";

export const dynamic = "force-dynamic";

/** Search engines stay out until the shop has its real prices. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const sample = await db().getCatalog().then(isSampleShop, () => true);
  return { rules: sample ? { userAgent: "*", disallow: "/" } : { userAgent: "*", allow: "/", disallow: ["/api/", "/order/", "/checkout"] } };
}
