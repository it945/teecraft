import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderShirts, WhenPlaced } from "@/components/checkout/order-shirts";
import { Logo } from "@/components/logo";
import { StandingPencil } from "@/components/shirt/pencil";
import { db } from "@/db";
import { picturesIn } from "@/lib/design/schema";
import { deliveryTime, money } from "@/lib/shop";
import { orderForPage } from "@/server/orders";
import { stripe } from "@/server/stripe";

export const metadata: Metadata = { title: "Your order", robots: { index: false }, referrer: "no-referrer" };

const PROGRESS = {
  new: { text: "We print it next.", part: 0.3333 },
  printing: { text: "We are printing it.", part: 0.5 },
  sent: { text: "It is on its way.", part: 0.6667 },
} as const;

export default async function OrderPage(props: PageProps<"/order/[token]">) {
  const { token } = await props.params;
  const order = await orderForPage(token, db(), stripe());
  if (!order) notFound();
  const { settings } = await db().getCatalog();
  const placed = order.status === "paid" || order.status === "sample";
  const a = order.address;
  const pictures = picturesIn(order.lines.flatMap((l) => l.items));
  const sample = order.isSample ? <span className="text-small text-soft">sample</span> : null;

  return (
    <div className="po">
      <header className="tc-night">
        <div className="hm-w po-head">
          <Link href="/" aria-label="TeeCraft, home" className="block py-1.5">
            <Logo />
          </Link>
        </div>
      </header>
      <main>
        <section className="po-done tc-night" aria-label="Your shirts">
          <div className="hm-w">
        {placed ? (
          <>
            <h1 className="sr-only">Order placed. {PROGRESS[order.stage].text}</h1>
            <div className="po-acts">
              <span>{order.lines.some((l) => !l.designName) ? "You drew it." : "You chose it."}</span>
              <span className="po-now">{PROGRESS[order.stage].text}</span>
              <span>You wear it.</span>
            </div>
          </>
        ) : (
          <h1 className="hm-h1 pt-8">{order.status === "cancelled" ? "This order was not paid" : "We are waiting for your payment"}</h1>
        )}
        <div className="po-line po-line3" aria-hidden="true">
          <i />
          <i style={{ transform: `scaleX(${placed ? PROGRESS[order.stage].part : 0})` }} />
          <div className="po-pen" style={{ transform: `translateX(${placed ? PROGRESS[order.stage].part * 100 : 0}%)` }}>
            <StandingPencil />
          </div>
        </div>
          </div>
          <OrderShirts token={order.token} lines={order.lines.map((l) => ({ cut: l.productId, shirt: l.shirtColor, items: l.items }))} />
        </section>
        <div className="hm-w po-grid2">
            <p className="hm-h1">
              {placed
                ? order.stage === "sent"
                  ? "It is on its way"
                  : `It should arrive in ${deliveryTime(settings)}`
                : order.status === "cancelled"
                  ? "Nothing was charged"
                  : "Stripe has not confirmed it yet. This page updates by itself."}
            </p>
          <div>
            <dl className="po-dl2">
              <dt>Order</dt>
              <dd>{order.number}</dd>
              <dt>Going to</dt>
              <dd>
                {a.name}, {a.street}, {a.city}, {a.state} {a.zip}
              </dd>
              <dt>Email</dt>
              <dd>{a.email}</dd>
              <dt>Shirts</dt>
              <dd>
                {order.lines.map((l, n) => (
                  <span key={n} className="block">
                    {l.quantity} × {l.productName}, size {l.size}
                  </span>
                ))}
              </dd>
              {pictures.length > 0 && (
                <>
                  <dt>{pictures.length === 1 ? "Picture" : "Pictures"}</dt>
                  <dd>
                    {pictures.map((id, n) => (
                      <a key={id} className="tc-inline mr-4" href={`/api/uploads/${id}?order=${order.token}`} target="_blank" rel="noreferrer">
                        {pictures.length === 1 ? "Open at full size" : `Open picture ${n + 1}`}
                      </a>
                    ))}
                  </dd>
                </>
              )}
              <dt>Total</dt>
              <dd>
                {money(order.totalCents, order.currency)} {sample}
              </dd>
            </dl>
            <p className="mt-6">
              Something wrong?{" "}
              <Link href="/contact" className="tc-inline">
                Write to us
              </Link>{" "}
              and give the order number.
            </p>
            {order.status === "sample" && <p className="mt-2 text-small text-soft">This is a sample: nothing was charged or sent.</p>}
            <WhenPlaced status={order.status} />
          </div>
        </div>
      </main>
    </div>
  );
}
