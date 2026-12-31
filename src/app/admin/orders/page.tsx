import type { Metadata } from "next";
import Link from "next/link";
import { When } from "@/components/admin/when";
import { db } from "@/db";
import { ORDER_VIEWS, ORDERS_PER_PAGE, STAGE_NAMES, VIEW_NAMES, type OrderView } from "@/lib/orders";
import { money } from "@/lib/shop";
import { adminOnly } from "@/server/admin";

export const metadata: Metadata = { title: "Orders" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function OrdersPage(props: PageProps<"/admin/orders">) {
  await adminOnly();
  const query = await props.searchParams;
  const search = one(query.q).slice(0, 100);
  const view: OrderView = ORDER_VIEWS.find((v) => v === one(query.show)) ?? (search ? "all" : "open");
  const page = Math.max(1, Math.trunc(Number(one(query.page))) || 1);
  const { orders, total } = await db().listOrders(view, search, page);
  const pages = Math.max(1, Math.ceil(total / ORDERS_PER_PAGE));
  const address = (change: { show?: string; page?: number }) => `/admin/orders?${new URLSearchParams({ show: change.show ?? view, ...(search ? { q: search } : {}), ...(change.page && change.page > 1 ? { page: String(change.page) } : {}) })}`;

  return (
    <>
      <h1 className="hm-h2">Orders</h1>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
        <nav aria-label="Which orders" className="sh-chips">
          {ORDER_VIEWS.map((v) => (
            <Link key={v} href={address({ show: v })} className="sh-chip" aria-current={v === view ? "true" : undefined}>
              {VIEW_NAMES[v]}
            </Link>
          ))}
        </nav>
        <form action="/admin/orders" role="search" className="flex w-full max-w-md gap-2">
          <input type="hidden" name="show" value="all" />
          <label htmlFor="order-search" className="sr-only">
            Search by order number, name or email
          </label>
          <input id="order-search" name="q" defaultValue={search} placeholder="Order number, name or email" className="st-in min-w-0 flex-1" />
          <button type="submit" className="tc-quiet">
            Search
          </button>
        </form>
      </div>
      <p role="status" className="mt-6">
        {total === 1 ? "1 order" : `${total} orders`}
        {search ? ` for “${search}”` : ""}
      </p>
      {orders.length > 0 ? (
        <ul className="mt-4 border-t border-line">
          {orders.map((o) => (
            <li key={o.id} className="border-b border-line">
              <Link href={`/admin/orders/${o.id}`} className="ad-row">
                <span className="font-medium">{o.number}</span>
                <span className="min-w-0">
                  <span className="block truncate">{o.name}</span>
                  <span className="block truncate text-small text-soft">{o.email}</span>
                </span>
                <span>{o.shirts === 1 ? "1 shirt" : `${o.shirts} shirts`}</span>
                <span>
                  {money(o.totalCents, o.currency)} {o.isSample && <span className="text-small text-soft">sample</span>}
                </span>
                <span className="text-soft">
                  <When date={o.createdAt} />
                </span>
                <span className="ad-stage" data-stage={o.status === "pending" || o.status === "cancelled" ? "unpaid" : o.stage}>
                  {o.status === "pending" ? "Not paid yet" : o.status === "cancelled" ? "Cancelled" : STAGE_NAMES[o.stage]}
                  {o.stockShort && ", stock too low"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 max-w-[34em]">{search ? "Nothing matches. Try a part of the name, or the order number such as TC-1001." : "Nothing here. New orders appear as soon as they are paid."}</p>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-8 flex items-center gap-6">
          {page > 1 && <Link className="tc-link" href={address({ page: page - 1 })}>Newer</Link>}
          <span>
            Page {page} of {pages}
          </span>
          {page < pages && <Link className="tc-link" href={address({ page: page + 1 })}>Older</Link>}
        </nav>
      )}
    </>
  );
}
