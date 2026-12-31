"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SHOW_COLOR } from "@/components/home/sections";
import { ShirtView } from "@/components/shirt/shirt-view";
import { Icon } from "@/components/ui/icon";
import { Money, Sample } from "@/components/ui/money";
import { Quantity } from "@/components/ui/quantity";
import { goToSizes, SizePicker } from "@/components/ui/size-picker";
import { Swatches } from "@/components/ui/swatches";
import { UploadButton } from "@/components/ui/upload-button";
import { nameOfShirt, SHIRTS } from "@/lib/design/palette";
import { printById } from "@/lib/design/prints";
import { SIZES, type CutId, type Side, type Size } from "@/lib/design/types";
import { deliveryTime, inStock, money, productOf, unitPrice } from "@/lib/shop";
import { useShop } from "@/shop/provider";

export function ProductView({ cut, printId }: { cut: CutId; printId: string | null }) {
  const { s, store, catalog } = useShop();
  const router = useRouter();
  const print = printId ? printById(printId) : undefined;
  const product = productOf(catalog, cut);
  const { settings } = catalog;

  const available = (z: Size) => inStock(catalog, cut, z) > 0;
  const [picked, setSize] = useState<Size | null>(null);
  // The size this visitor used last is the best first guess.
  const size = picked ?? (available(s.size) ? s.size : (SIZES.find(available) ?? s.size));
  const [shirt, setShirt] = useState(print?.shirt ?? SHOW_COLOR[cut]);
  const [side, setSide] = useState<Side>("front");
  const [wanted, setQty] = useState(1);
  const stock = inStock(catalog, cut, size);
  const qty = Math.max(1, Math.min(wanted, stock));
  const items = print?.items ?? [];
  const price = unitPrice(catalog, cut, items);

  const add = () => {
    store.setSize(size);
    store.addToCart({ cut, shirt, items, design: print?.name ?? "", size, qty });
  };
  const prepare = () => {
    if (print) store.loadPrint(print);
    else {
      // The customer's own drawing comes along; our sample does not.
      if (store.state.sample) store.commit(() => [], { selected: null });
      store.set({ shirt, tool: "start", step: "design", side: "front" });
      store.setCut(cut);
    }
    store.setSize(size);
  };
  const design = () => {
    prepare();
    router.push("/design");
  };

  return (
    <div className="sh-one">
      <div className="sh-stage tc-night tc-wall">
        <div className="sh-tee">
          <ShirtView cut={cut} shirt={shirt} items={items} side={side} cloth="live" />
        </div>
        <div role="group" aria-label="Side of the shirt" className="st-side">
          {(["front", "back"] as const).map((x) => (
            <button key={x} type="button" className="st-opt min-w-14!" aria-pressed={side === x} onClick={() => setSide(x)}>
              {x === "front" ? "Front" : "Back"}
            </button>
          ))}
        </div>
      </div>
      <div className="sh-buy">
        <Link href="/shop" className="tc-link -ml-1.5 gap-1">
          <Icon name="back" />
          All shirts
        </Link>
        <h1 className="sh-one-title">{print?.name ?? product.name}</h1>
        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-6">
          <p>{print ? `${product.name}, ${nameOfShirt(shirt).toLowerCase()}` : "Plain, ready for your own design"}</p>
          <p className="text-lead">
            <Money cents={price} sample={product.isSample} />
          </p>
        </div>

        {!print && (
          <div className="mt-6">
            <p className="pb-2 font-medium">Color: {nameOfShirt(shirt)}</p>
            <Swatches label="Shirt color" colors={SHIRTS} value={shirt} onPick={setShirt} />
          </div>
        )}
        <div className="mt-6">
          <SizePicker cut={cut} size={size} onPick={setSize} />
        </div>
        <div className="mt-5 flex items-center justify-between">
          <span className="font-medium">How many</span>
          <Quantity value={qty} onLess={() => setQty(qty - 1)} onMore={() => setQty(qty + 1)} full={qty >= stock} />
        </div>

        <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 leading-[1.4]">
          <dt className="font-medium">Delivery</dt>
          <dd>
            {money(settings.deliveryCents, settings.currency)}, {deliveryTime(settings)}
          </dd>
          <dt className="font-medium">Returns</dt>
          <dd>Within {settings.returnsDays} days</dd>
          <dt className="font-medium">In stock</dt>
          <dd>
            {stock} in size {size} <Sample>all sample figures</Sample>
          </dd>
        </dl>

        <div className="mt-4 mb-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          {!print && <UploadButton before={prepare} />}
          <button type="button" className="tc-link cursor-pointer" onClick={print ? design : add} disabled={!stock}>
            {print ? "Change it first" : "Add it plain to the cart"}
          </button>
        </div>
        <div className="hm-cta">
          <p className="hm-near">
            <span>Delivery {money(settings.deliveryCents, settings.currency)}</span>
            <span>Returns {settings.returnsDays} days</span>
            <span>{stock} in stock</span>
            <Sample />
          </p>
          <p className="hm-price">
            <Money cents={price} sample={product.isSample} />
            <button type="button" className="hm-pick" aria-label={`Size ${size}. Choose a size`} onClick={goToSizes}>
              <span>Size {size}</span>
            </button>
          </p>
          <button type="button" className="tc-buy" onClick={print ? add : design} disabled={!stock}>
            {!stock ? "Sold out" : print ? "Add to cart" : "Design this shirt"}
          </button>
        </div>
      </div>
    </div>
  );
}
