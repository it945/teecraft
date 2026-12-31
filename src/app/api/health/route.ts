import { db } from "@/db";
import { isLiveKey, stripe } from "@/server/stripe";
import { isSampleShop } from "@/lib/shop";

export const dynamic = "force-dynamic";

/** Shows whether a deploy is connected. It gives no values away. */
export async function GET() {
  const payments = !stripe() ? "not set" : isLiveKey() ? "live" : "test";
  try {
    const data = db();
    await data.ping();
    return Response.json({ ok: true, data: data.source, samplePrices: isSampleShop(await data.getCatalog()), payments });
  } catch (error) {
    console.error("The database cannot be reached", error);
    return Response.json({ ok: false, data: "not connected", payments }, { status: 503 });
  }
}
