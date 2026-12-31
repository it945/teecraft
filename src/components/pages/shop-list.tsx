"use client";

import Link from "next/link";
import { SHOW_COLOR } from "@/components/home/sections";
import { PencilShape } from "@/components/shirt/pencil";
import { ShirtView } from "@/components/shirt/shirt-view";
import { Money } from "@/components/ui/money";
import { PRINTS } from "@/lib/design/prints";
import { drawShirt } from "@/lib/design/shirt";
import { SIZES, type CutId, type Item, type Size } from "@/lib/design/types";
import { inStock, productOf, unitPrice } from "@/lib/shop";
import { useShop } from "@/shop/provider";

const BLANK = drawShirt("regular-tee", "#ffffff", "front");

export type Show = "all" | "plain" | "printed";
type Entry = { id: string; name: string; about: string; cut: CutId; shirt: string; items: Item[]; printed: boolean };

const SHOWS: { id: Show; label: string }[] = [
  { id: "all", label: "Every shirt" },
  { id: "plain", label: "Plain, to design" },
  { id: "printed", label: "Ready printed" },
];

/** The filter lives in the address, so Back and shared links work the way people expect. */
const address = (show: Show, size: Size | null) => {
  const q = new URLSearchParams({ ...(show === "all" ? {} : { show }), ...(size ? { size } : {}) }).toString();
  return q ? `/shop?${q}` : "/shop";
};

export function ShopList({ show, size }: { show: Show; size: Size | null }) {
  const { catalog } = useShop();
  const all: Entry[] = [
    ...PRINTS.map((p) => ({ ...p, about: p.about, printed: true })),
    ...catalog.products.map((p) => ({ id: p.id, name: p.name, about: "Plain, ready for your design", cut: p.id, shirt: SHOW_COLOR[p.id], items: [], printed: false })),
  ];
  const found = all.filter((e) => (show === "all" || e.printed === (show === "printed")) && (!size || inStock(catalog, e.cut, size) > 0));

  return (
    <>
      <div className="sh-top">
        <h1 className="sh-title">Shirts</h1>
        <div className="flex flex-wrap gap-x-12 gap-y-5">
        <nav aria-label="Kind of shirt">
          <p className="pb-2 font-medium">Show</p>
          <div className="sh-chips">
            {SHOWS.map((x) => (
              <Link key={x.id} href={address(x.id, size)} scroll={false} className="sh-chip" aria-current={x.id === show ? "true" : undefined}>
                {x.label}
              </Link>
            ))}
          </div>
        </nav>
        <nav aria-label="Size in stock">
          <p className="pb-2 font-medium">In stock in my size</p>
          <div className="sh-chips sh-sizes">
            <Link href={address(show, null)} scroll={false} className="sh-chip" aria-current={size ? undefined : "true"}>
              Any
            </Link>
            {SIZES.map((z) => (
              <Link key={z} href={address(show, z)} scroll={false} className="sh-chip" aria-current={z === size ? "true" : undefined}>
                {z}
              </Link>
            ))}
          </div>
        </nav>
        </div>
      </div>
      <p role="status" className="mt-8">
        {found.length === 1 ? "1 shirt" : `${found.length} shirts`}
        {size ? ` in stock in size ${size}` : ""}
      </p>
      {found.length ? (
        <ul className="sh-list">
          {found.map((e) => (
            <li key={e.id}>
              <Link href={`/shop/${e.id}`} className="sh-card">
                <span className="sh-pic">
                  <span className="relative block aspect-[800/830] w-full">
                    <ShirtView cut={e.cut} shirt={e.shirt} items={e.items} cloth />
                  </span>
                </span>
                <span className="block leading-[1.4]">
                  <span className="sh-name">{e.name}</span>
                  <span className="block text-soft">{e.about}</span>
                  <Money cents={unitPrice(catalog, e.cut, e.items)} sample={productOf(catalog, e.cut).isSample} />
                </span>
              </Link>
            </li>
          ))}
          {show !== "printed" && (
            <li>
              <Link href="/design" className="sh-card">
                <span className="sh-pic">
                  <svg viewBox="0 20 800 830" aria-hidden="true" className="block w-full overflow-visible">
                    <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 14">
                      <path d={BLANK.body} />
                      <path d={BLANK.seam} />
                    </g>
                    <g transform="translate(424 452) rotate(40) scale(1.1)">
                      <PencilShape />
                    </g>
                  </svg>
                </span>
                <span className="block leading-[1.4]">
                  <span className="sh-name">Yours</span>
                  <span className="block text-soft">Draw it, or upload a picture</span>
                </span>
              </Link>
            </li>
          )}
        </ul>
      ) : (
        <div className="mt-10 max-w-[34em]">
          <p>Nothing here is in stock in size {size} right now.</p>
          <Link href={address(show, null)} scroll={false} className="tc-link">
            Show every size
          </Link>
        </div>
      )}
    </>
  );
}
