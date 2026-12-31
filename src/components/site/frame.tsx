"use client";

import type { ReactNode } from "react";
import { useShop } from "@/shop/provider";
import { CartDrawer } from "./cart-drawer";

/** Holds every page. While the cart is open, the page behind it cannot be reached. */
export function Frame({ children }: { children: ReactNode }) {
  const { s, store } = useShop();
  const { toast } = s;
  return (
    <div id="top" className="tc-root st-site">
      <div inert={s.cartOpen}>{children}</div>
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 top-20 z-[30] flex justify-center">
        <div
          className="flex min-h-12 items-center gap-4 bg-ink px-4 text-white transition-[opacity,visibility] duration-[280ms] ease-quiet"
          style={{ opacity: toast.shown ? 1 : 0, visibility: toast.shown ? "visible" : "hidden", pointerEvents: toast.shown ? "auto" : "none" }}
        >
          <span>{toast.text}</span>
          {toast.undo && toast.shown && (
            <button type="button" onClick={store.undo} className="min-h-12 cursor-pointer px-1 underline underline-offset-[5px]">
              Undo
            </button>
          )}
        </div>
      </div>
      <CartDrawer />
    </div>
  );
}
