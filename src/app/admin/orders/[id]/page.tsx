import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintSheet } from "@/components/admin/print-sheet";
import { StagePicker } from "@/components/admin/stage-picker";
import { When } from "@/components/admin/when";
import { Icon } from "@/components/ui/icon";
import { db } from "@/db";
import { money } from "@/lib/shop";
import { adminOnly } from "@/server/admin";

export const metadata: Metadata = { title: "Order" };

export default async function OrderDetailPage(props: PageProps<"/admin/orders/[id]">) {
  await adminOnly();
  const id = Number((await props.params).id);
  const order = Number.isInteger(id) && id > 0 ? await db().getOrderById(id) : null;
  if (!order) notFound();
  const a = order.address;
  const settled = order.status === "paid" || order.status === "sample";

  return (
    <>
      <Link href="/admin/orders" className="tc-link -ml-1.5 gap-1">
        <Icon name="back" />
        Orders
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div>
          <h1 className="hm-h2">{order.number}</h1>
          <p className="mt-2">
            <When date={order.createdAt} />
            {order.status === "sample" ? ", a sample order without payment" : order.status === "paid" ? ", paid" : order.status === "cancelled" ? ", cancelled and not paid" : ", not paid yet"}
          </p>
        </div>
        {settled && <StagePicker id={order.id} stage={order.stage} />}
      </div>
      {order.stockShort && <p className="po-alert mt-6! mb-0!">A shirt in this order sold out before the payment arrived. Please check your stock and tell the customer.</p>}

      <div className="mt-10 grid gap-10 desk:grid-cols-[minmax(0,5fr)_minmax(0,11fr)]">
        <section aria-labelledby="customer">
          <h2 id="customer" className="st-h">
            Customer
          </h2>
          <address className="mt-3 not-italic [overflow-wrap:anywhere]">
            {a.name}
            <br />
            {a.street}
            <br />
            {a.city}, {a.state} {a.zip}
            <br />
            {a.country}
          </address>
          <a href={`mailto:${a.email}?subject=${encodeURIComponent(`Your TeeCraft order ${order.number}`)}`} className="tc-link [overflow-wrap:anywhere]">
            {a.email}
          </a>
          <dl className="mt-4 grid max-w-xs grid-cols-[1fr_auto] gap-y-1 border-t border-line pt-4">
            <dt>Shirts</dt>
            <dd>{money(order.itemsCents, order.currency)}</dd>
            <dt>Delivery</dt>
            <dd>{money(order.deliveryCents, order.currency)}</dd>
            <dt className="font-semibold">Total</dt>
            <dd className="font-semibold">{money(order.totalCents, order.currency)}</dd>
          </dl>
          <Link href={`/order/${order.token}`} className="tc-link mt-2">
            See what the customer sees
          </Link>
        </section>
        <section aria-labelledby="to-print" className="min-w-0">
          <h2 id="to-print" className="st-h">
            To print
          </h2>
          <PrintSheet token={order.token} lines={order.lines} currency={order.currency} />
        </section>
      </div>
    </>
  );
}
