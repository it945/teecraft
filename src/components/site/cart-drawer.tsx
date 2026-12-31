"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { ShirtView } from "@/components/shirt/shirt-view";
import { Icon } from "@/components/ui/icon";
import { Money, Sample } from "@/components/ui/money";
import { Quantity } from "@/components/ui/quantity";
import { productOf, unitPrice, type Catalog } from "@/lib/shop";
import { useShop } from "@/shop/provider";
import type { CartLine } from "@/shop/store";

export const lineTotal = (catalog: Catalog, l: CartLine) => unitPrice(catalog, l.cut, l.items) * l.qty;
export const cartTotal = (catalog: Catalog, cart: CartLine[]) => cart.reduce((n, l) => n + lineTotal(catalog, l), 0);
export const aboutLine = (l: Pick<CartLine, "size" | "design" | "items">) => `Size ${l.size}, ${l.design || (l.items.length ? "your design" : "plain")}`;

export function CartDrawer() {
  const { s, store, catalog } = useShop();
  const router = useRouter();
  const closeButton = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const open = s.cartOpen;
  const close = () => store.set({ cartOpen: false });

  useEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    if (open) closeButton.current?.focus({ preventScroll: true });
    else [...document.querySelectorAll<HTMLElement>("[data-cart-button]")].find((e) => e.offsetParent)?.focus({ preventScroll: true });
  }, [open]);

  const items = cartTotal(catalog, s.cart);
  const shown = { opacity: open ? 1 : 0, visibility: open ? ("visible" as const) : ("hidden" as const) };

  return (
    <>
      <button type="button" className="st-shade" aria-label="Close the cart" tabIndex={-1} onClick={close} style={shown} />
      <aside
        className="st-cart"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        onKeyDown={(e) => e.key === "Escape" && close()}
        style={{ ...shown, transform: open ? "none" : "translateX(24px)" }}
      >
        <div className="flex items-center justify-between py-3 pr-3 pl-6">
          <h2 id="cart-title" className="st-h">
            Your cart
          </h2>
          <button ref={closeButton} type="button" className="tc-icon" aria-label="Close the cart" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-6">
          {s.removed && (
            <p role="status" className="mb-4 flex items-center justify-between bg-accent-soft pl-4">
              Shirt removed.
              <button type="button" className="min-h-12 cursor-pointer px-4 underline underline-offset-[5px]" onClick={store.putBack}>
                Put it back
              </button>
            </p>
          )}
          {!s.cart.length && (
            <>
              <p className="mt-6 mb-4">Your cart is empty. The shirt you were drawing is still here.</p>
              <button type="button" className="st-opt px-4!" onClick={close}>
                Back to the shirt
              </button>
            </>
          )}
          {s.cart.map((l) => (
            <article key={l.id} className="grid grid-cols-[88px_minmax(0,1fr)] gap-3 border-t border-line py-4">
              <div className="po-thumb tc-night tc-wall">
                <ShirtView cut={l.cut} shirt={l.shirt} items={l.items} cloth />
              </div>
              <div className="min-w-0">
                <div className="flex justify-between gap-2 leading-[1.3]">
                  <h3 className="font-medium">{productOf(catalog, l.cut).name}</h3>
                  <span>
                    <Money cents={lineTotal(catalog, l)} sample={false} />
                  </span>
                </div>
                <p className="mt-0.5 mb-3 text-small text-soft">{aboutLine(l)}</p>
                <div className="flex flex-wrap items-center justify-between gap-x-2">
                  <Quantity value={l.qty} onLess={() => store.changeLine(l.id, -1)} onMore={() => store.changeLine(l.id, 1)} full={!store.room(l.cut, l.size)} />
                  <button type="button" className="tc-link cursor-pointer" onClick={() => store.removeLine(l.id)}>
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
        {s.cart.length > 0 && (
          <div className="border-t border-line px-6 pt-4 pb-[calc(16px+env(safe-area-inset-bottom,0px))]">
            <dl className="mb-4 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
              <dt>Shirts</dt>
              <dd className="text-right">
                <Money cents={items} />
              </dd>
              <dt>Delivery</dt>
              <dd className="text-right">
                <Money cents={catalog.settings.deliveryCents} />
              </dd>
              <dt className="font-semibold">Total</dt>
              <dd className="text-right font-semibold">
                <Money cents={items + catalog.settings.deliveryCents} sample={false} /> <Sample />
              </dd>
            </dl>
            <button
              type="button"
              className="tc-buy"
              onClick={() => {
                close();
                router.push("/checkout");
              }}
            >
              Go to checkout
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
