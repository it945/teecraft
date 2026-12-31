"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";
import { post } from "@/shop/send";

export const LOST = "The connection dropped. What you entered is still here. Please try again.";

export function AdminHeader({ name, waiting }: { name: string | null; waiting: { orders: number; messages: number } | null }) {
  const path = usePathname();
  const links = [
    { href: "/admin/orders", label: "Orders", count: waiting?.orders ?? 0 },
    { href: "/admin/messages", label: "Messages", count: waiting?.messages ?? 0 },
    { href: "/admin/shop", label: "Prices and stock", count: 0 },
    { href: "/admin/account", label: "Account", count: 0 },
  ];
  return (
    <header className="border-b border-line">
      <div className="hm-w flex min-h-[72px] flex-wrap items-center gap-x-8">
        <Link href="/" aria-label="TeeCraft, to the shop" className="block py-1.5">
          <Logo />
        </Link>
        {name && (
          <>
            <nav aria-label="Admin" className="flex flex-wrap gap-x-7 desk:ml-auto">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="tc-link tc-nav gap-2" aria-current={path.startsWith(l.href) ? "page" : undefined}>
                  {l.label}
                  {l.count > 0 && <span className="ad-count" aria-label={`${l.count} waiting`}>{l.count}</span>}
                </Link>
              ))}
            </nav>
            <button
              type="button"
              className="tc-link cursor-pointer"
              onClick={async () => {
                await post("/api/admin/sign-out", {}, LOST);
                // A full load, so nothing the admin saw stays in the page.
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                window.location.assign("/admin/login");
              }}
            >
              Sign out
            </button>
          </>
        )}
      </div>
    </header>
  );
}
