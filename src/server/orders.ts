import "server-only";
import type Stripe from "stripe";
import { z } from "zod";
import type { NewOrder, Order, OrderLine, ShopData } from "@/db";
import { cutSchema, itemsSchema, picturesIn, shirtColorSchema, sizeSchema } from "@/lib/design/schema";
import { checkAddress, type AddressForm } from "@/lib/forms";
import { deliveryTime, inStock, isSampleShop, MAX_QUANTITY, productOf, unitPrice } from "@/lib/shop";
import { checkoutParams } from "./stripe";

export const checkoutSchema = z.object({
  form: z.object({ mail: z.string(), name: z.string(), street: z.string(), city: z.string(), state: z.string(), zip: z.string() }).partial(),
  lines: z
    .array(
      z.object({
        cut: cutSchema,
        shirt: shirtColorSchema,
        size: sizeSchema,
        qty: z.number().int().min(1).max(MAX_QUANTITY),
        items: itemsSchema,
        design: z.string().max(80),
      }),
    )
    .min(1)
    .max(20),
});
export type CheckoutRequest = z.infer<typeof checkoutSchema>;

export type CheckoutResult =
  | { ok: true; url: string; order: Order }
  | { ok: false; status: number; error: string; fields?: Record<string, string> };

type Tools = {
  data: ShopData;
  /** Null while no Stripe key is set. */
  stripe: Pick<Stripe, "checkout"> | null;
  liveKey: boolean;
  site: string;
};

const no = (status: number, error: string, fields?: Record<string, string>): CheckoutResult => ({ ok: false, status, error, fields });

/** Checks the order, saves it, and says where the customer goes next. */
export async function startCheckout(request: CheckoutRequest, { data, stripe, liveKey, site }: Tools): Promise<CheckoutResult> {
  const fields = checkAddress(request.form);
  if (Object.keys(fields).length) return no(400, "Please look at the marked fields.", fields);

  const catalog = await data.getCatalog();
  const sample = isSampleShop(catalog);
  if (stripe && liveKey && sample) {
    console.error("Checkout stopped: the Stripe key is live, but the shop still has sample prices. See docs/hostinger.md.");
    return no(503, "The shop is not open for payments yet. Nothing was charged.");
  }
  if (!stripe && data.source !== "sample") {
    console.error("Checkout stopped: STRIPE_SECRET_KEY is not set.");
    return no(503, "The shop is not open for payments yet. Nothing was charged.");
  }

  // The same shirt can sit in two lines, so stock is counted over the whole cart.
  const wanted = new Map<string, number>();
  for (const l of request.lines) {
    const key = `${l.cut}/${l.size}`;
    wanted.set(key, (wanted.get(key) ?? 0) + l.qty);
  }
  for (const l of request.lines) {
    const left = inStock(catalog, l.cut, l.size);
    if ((wanted.get(`${l.cut}/${l.size}`) ?? 0) > left) {
      const name = productOf(catalog, l.cut).name;
      return no(409, left ? `Only ${left} of the ${name} in size ${l.size} are left. Please lower the quantity in your cart.` : `The ${name} in size ${l.size} is sold out. Please choose another size.`);
    }
  }

  const uploadIds = [...new Set(request.lines.flatMap((l) => picturesIn(l.items)))];
  if ((await data.missingUploads(uploadIds)).length) return no(409, "A picture did not reach us. Please try again.");

  const lines: OrderLine[] = request.lines.map((l) => ({
    productId: l.cut,
    productName: productOf(catalog, l.cut).name,
    shirtColor: l.shirt,
    size: l.size,
    quantity: l.qty,
    unitCents: unitPrice(catalog, l.cut, l.items),
    designName: l.design,
    items: l.items,
  }));
  const f = trimmed(request.form);
  const order = await data.createOrder({
    address: { email: f.mail, name: f.name, street: f.street, city: f.city, state: f.state, zip: f.zip, country: "US" },
    lines,
    deliveryCents: catalog.settings.deliveryCents,
    currency: catalog.settings.currency,
    uploadIds,
    status: stripe ? "pending" : "sample",
    isSample: sample,
  } satisfies NewOrder);

  if (!stripe) return { ok: true, order, url: `${site}/order/${order.token}` };

  const session = await stripe.checkout.sessions.create(checkoutParams(order, site, deliveryTime(catalog.settings)), { idempotencyKey: `order-${order.token}` });
  if (!session.url) throw new Error("Stripe returned no payment page");
  await data.setCheckoutSession(order.id, session.id);
  return { ok: true, order, url: session.url };
}

const trimmed = (form: AddressForm) =>
  Object.fromEntries((["mail", "name", "street", "city", "state", "zip"] as const).map((k) => [k, (form[k] ?? "").trim()])) as Record<"mail" | "name" | "street" | "city" | "state" | "zip", string>;

type Session = Pick<Stripe.Checkout.Session, "id" | "metadata" | "payment_status" | "payment_intent">;

/** Records what Stripe says about a payment. Safe to call as often as Stripe repeats itself. */
export async function settle(data: ShopData, session: Session, expired = false): Promise<void> {
  const id = Number(session.metadata?.order_id);
  if (!Number.isInteger(id) || id < 1) return;
  const order = await data.getOrderById(id);
  // Another app can share the Stripe account, so the session must be the one this order started.
  if (!order || (order.stripeSessionId && order.stripeSessionId !== session.id)) return;
  if (session.payment_status === "paid") {
    const payment = session.payment_intent;
    await data.markPaid(id, typeof payment === "string" ? payment : (payment?.id ?? null));
  } else if (expired) {
    await data.markCancelled(id);
  }
}

/** The order for its page. Asks Stripe directly if the message about the payment has not arrived yet. */
export async function orderForPage(token: string, data: ShopData, stripe: Pick<Stripe, "checkout"> | null): Promise<Order | null> {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  const order = await data.getOrderByToken(token);
  if (!order || order.status !== "pending" || !order.stripeSessionId || !stripe) return order;
  try {
    await settle(data, await stripe.checkout.sessions.retrieve(order.stripeSessionId));
  } catch (error) {
    console.error("Stripe could not confirm the payment yet", error);
    return order;
  }
  return data.getOrderByToken(token);
}
