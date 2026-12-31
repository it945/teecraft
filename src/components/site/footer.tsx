"use client";

import Link from "next/link";
import { Logo } from "@/components/logo";
import { isSampleShop } from "@/lib/shop";
import { useShop } from "@/shop/provider";
import { FOOTER_LINKS } from "./links";

export function SiteFooter() {
  const { catalog } = useShop();
  return (
    <footer className="hm-foot hm-dark">
      <div className="hm-w hm-end">
        <h2 className="hm-h2 max-w-[9em] text-white!">The next one has your line on it</h2>
        <Link href="/" className="hm-line">
          Back to the shirt
        </Link>
      </div>
      <div className="hm-w grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-x-16 gap-y-10 pt-16 pb-12">
        <div>
          <span className="inline-block bg-page px-4 py-3">
            <Logo />
          </span>
          <p className="mt-4 max-w-[22em]">Shirts printed from your own drawings, words and pictures.</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 content-start gap-x-6">
          {FOOTER_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="tc-link tc-nav justify-start!">
              {l.label}
            </Link>
          ))}
        </nav>
        <div>
          <p>[MISSING: email, phone and address]</p>
          <Link href="/admin" className="tc-link tc-nav mt-2 justify-start!" prefetch={false}>
            Admin sign in
          </Link>
        </div>
      </div>
      {isSampleShop(catalog) && (
        <div className="hm-w pb-8">
          <p className="border-t border-white/30 pt-6 text-small leading-normal">
            This is a sample site. Prices, stock, sizes and times are samples, and no real money is taken. The film and the people in it are sample material too.
          </p>
        </div>
      )}
    </footer>
  );
}
