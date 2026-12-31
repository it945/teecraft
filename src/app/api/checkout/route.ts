import { db } from "@/db";
import { problem, readJson, siteUrl, TOO_MANY } from "@/server/http";
import { checkoutSchema, startCheckout } from "@/server/orders";
import { allowed } from "@/server/rate-limit";
import { isLiveKey, stripe } from "@/server/stripe";

export async function POST(request: Request) {
  if (!allowed(request, "checkout", 20, 10)) return problem(429, TOO_MANY);
  const body = checkoutSchema.safeParse(await readJson(request, 4_000_000));
  if (!body.success) return problem(400, "Part of the order could not be read. Please check your cart and try again.");
  try {
    const result = await startCheckout(body.data, { data: db(), stripe: stripe(), liveKey: isLiveKey(), site: siteUrl(request) });
    return result.ok ? Response.json({ url: result.url }) : problem(result.status, result.error, result.fields);
  } catch (error) {
    console.error("Checkout failed", error);
    return problem(500, "The order did not go through. Nothing was charged, and your shirt is still here. Please try again.");
  }
}

export const maxDuration = 60;
