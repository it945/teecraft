"use client";

import { useEffect, useRef } from "react";
import { ShirtView } from "@/components/shirt/shirt-view";
import { Icon } from "@/components/ui/icon";
import { Money, Sample } from "@/components/ui/money";
import { Quantity } from "@/components/ui/quantity";
import { SizePicker } from "@/components/ui/size-picker";
import { checkShirt, hasBackPrint } from "@/lib/design/items";
import { deliveryTime, inStock, productOf, unitPrice } from "@/lib/shop";
import { useShop } from "@/shop/provider";

/** One more look at the shirt before it goes in the cart, with a fix beside every warning. */
export function CheckStep() {
  const { s, store, catalog } = useShop();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);

  const { settings } = catalog;
  const checks = checkShirt(s.items, s.shirt, store.measure);
  const todo = checks.filter((c) => !c.ok).length;
  const back = hasBackPrint(s.items);
  const stock = inStock(catalog, s.cut, s.size);
  const shirts = unitPrice(catalog, s.cut, s.items) * s.qty;

  return (
    <main className="st-check">
      <section className="st-prev tc-night tc-wall" aria-label="Front and back of your shirt">
        {(["front", "back"] as const).map((side) => (
          <figure key={side} className="m-0 min-w-0">
            <div className="relative aspect-[800/830] max-h-full w-full">
              <ShirtView cut={s.cut} shirt={s.shirt} items={s.items} side={side} cloth />
            </div>
            <figcaption className="text-center text-small">{side === "front" ? "Front" : back ? "Back, printed" : "Back, plain"}</figcaption>
          </figure>
        ))}
      </section>
      <section className="overflow-y-auto overscroll-contain px-6 pt-6 pb-8">
        <button type="button" className="tc-link st-desk -ml-1.5 cursor-pointer gap-1" onClick={() => store.set({ step: "design" })}>
          <Icon name="back" />
          Keep designing
        </button>
        <h1 ref={title} className="st-h text-h3! leading-[1.15]! outline-none" tabIndex={-1}>
          {todo ? (todo === 1 ? "One thing to look at" : `${todo} things to look at`) : "Your shirt is ready to print"}
        </h1>
        <ul className="mt-4 grid gap-3">
          {checks.map((c) => (
            <li key={c.id} className="grid grid-cols-[24px_1fr] gap-3 leading-[1.4]">
              <span className={c.ok ? undefined : "h-6 w-6 bg-accent"}>
                <Icon name={c.ok ? "check" : "alert"} />
              </span>
              <span>
                {c.text}
                {c.fix && (
                  <button type="button" className="st-opt mt-2 block px-4!" onClick={() => c.fix && store.fix(c.fix)}>
                    {c.fix.label}
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-8">
          <SizePicker cut={s.cut} size={s.size} onPick={store.setSize} />
        </div>
        <div className="mt-4 flex items-center justify-between">
          <span className="font-medium">How many</span>
          <Quantity value={s.qty} onLess={() => store.setQty(s.qty - 1)} onMore={() => store.setQty(s.qty + 1)} full={s.qty >= stock} />
        </div>
        <dl className="mt-6 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 border-t border-line pt-4 [&>dd]:text-right">
          <dt>
            {productOf(catalog, s.cut).name}, {back ? "front and back print" : "front print"}
          </dt>
          <dd>
            <Money cents={shirts} />
          </dd>
          <dt>Delivery, {deliveryTime(settings)}</dt>
          <dd>
            <Money cents={settings.deliveryCents} />
          </dd>
          <dt className="font-semibold">Total</dt>
          <dd className="font-semibold">
            <Money cents={shirts + settings.deliveryCents} />
          </dd>
        </dl>
        <p className="mt-3 leading-[1.4]">
          {stock} in stock. Returns within {settings.returnsDays} days. <Sample />
        </p>
      </section>
    </main>
  );
}
