import type Stripe from "stripe";
import { db } from "@/db";
import { problem } from "@/server/http";
import { settle } from "@/server/orders";
import { stripe } from "@/server/stripe";

/** Stripe calls this address when a payment changes. */
export async function POST(request: Request) {
  const client = stripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!client || !secret) {
    console.error("Stripe called, but STRIPE_SECRET_KEY or STRIPE_WEBHOOK_SECRET is not set.");
    return problem(503, "Payments are not set up");
  }
  let event: Stripe.Event;
  try {
    event = client.webhooks.constructEvent(await request.text(), request.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return problem(400, "The signature does not match");
  }
  // An error here answers 500, and Stripe tries again later.
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await settle(db(), event.data.object);
      break;
    case "checkout.session.expired":
    case "checkout.session.async_payment_failed":
      await settle(db(), event.data.object, true);
      break;
  }
  return Response.json({ received: true });
}
