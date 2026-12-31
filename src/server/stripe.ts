import "server-only";
import Stripe from "stripe";
import type { Order } from "@/db";
import { nameOfShirt } from "@/lib/design/palette";

let client: { key: string; stripe: Stripe } | null = null;

/** The Stripe client, or null while no key is set. */
export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (client?.key !== key) client = { key, stripe: new Stripe(key, { maxNetworkRetries: 2, timeout: 20_000 }) };
  return client.stripe;
}

/** True for a key that takes real money. */
export const isLiveKey = (key = process.env.STRIPE_SECRET_KEY ?? "") => /^(sk|rk)_live_/.test(key);

/** What Stripe Checkout shows and charges. Prices come from the order, never from the browser. */
export function checkoutParams(order: Order, site: string, delivery: string): Stripe.Checkout.SessionCreateParams {
  const currency = order.currency.toLowerCase();
  const a = order.address;
  return {
    mode: "payment",
    customer_email: a.email,
    client_reference_id: order.number,
    metadata: { order_id: String(order.id) },
    line_items: [
      ...order.lines.map((l) => ({
        quantity: l.quantity,
        price_data: {
          currency,
          unit_amount: l.unitCents,
          product_data: { name: l.productName, description: [l.designName || "Your design", nameOfShirt(l.shirtColor), `size ${l.size}`].join(", ") },
        },
      })),
      ...(order.deliveryCents ? [{ quantity: 1, price_data: { currency, unit_amount: order.deliveryCents, product_data: { name: `Delivery, ${delivery}` } } }] : []),
    ],
    payment_intent_data: {
      description: `TeeCraft order ${order.number}`,
      metadata: { order_id: String(order.id) },
      shipping: { name: a.name, address: { line1: a.street, city: a.city, state: a.state, postal_code: a.zip, country: a.country } },
    },
    success_url: `${site}/order/${order.token}`,
    cancel_url: `${site}/checkout?payment=cancelled`,
  };
}
