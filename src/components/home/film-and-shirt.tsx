"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { PencilShape } from "@/components/shirt/pencil";
import { PrintedItems } from "@/components/shirt/items";
import { Tee } from "@/components/shirt/tee";
import { usePencil } from "@/components/shirt/use-pencil";
import { Money, Sample } from "@/components/ui/money";
import { goToSizes, SizePicker } from "@/components/ui/size-picker";
import { UploadButton } from "@/components/ui/upload-button";
import { faint, isDark, markOn } from "@/lib/design/colour";
import { checkShirt, onSide } from "@/lib/design/items";
import { INKS } from "@/lib/design/palette";
import { deliveryTime, inStock, money, productOf, unitPrice } from "@/lib/shop";
import { useShop } from "@/shop/provider";
import { Film } from "./film";

const ON_DARK = ["#f4ecd8", "#e8684f", "#d8b24a", "#9cbfb1"];
const ON_LIGHT = ["#0f2e25", "#17644c", "#e8684f", "#5a4a1f"];

/** Four inks that show well on this shirt. The studio has them all. */
const inksFor = (shirt: string) => INKS.filter((c) => (isDark(shirt) ? ON_DARK : ON_LIGHT).includes(c.hex) && !faint(c.hex, shirt));

/** The first screen: the film, and beside it the shirt a visitor can draw on and buy. */
export function FilmAndShirt() {
  const { s, store, catalog } = useShop();
  const router = useRouter();
  const { pencil, live, handlers } = usePencil(store, { wipesSample: true });

  const dark = isDark(s.shirt);
  const front = onSide(s.items, "front");
  const drawnOnly = s.items.every((i) => i.type === "draw");
  // A drawing goes straight to the cart. Words and pictures pass the check first.
  const ready = s.items.length > 0 && (s.sample || (drawnOnly && checkShirt(s.items, s.shirt, store.measure).every((c) => c.ok)));
  const guide = s.wiping || (!s.sample && front.every((i) => i.type === "draw"));
  const guideInk = dark ? "#f4ecd8" : "#3c564d";
  const inks = inksFor(s.shirt);
  const resting = s.sample && !s.wiping;
  // The home page has one simple pencil, whatever was set in the studio.
  useEffect(() => {
    store.set((now) => ({
      side: "front", step: "design", selected: null, erasing: false, mirror: false, thickness: 4,
      ink: inksFor(now.shirt).some((c) => c.hex === now.ink) ? now.ink : isDark(now.shirt) ? ON_DARK[0] : ON_LIGHT[0],
    }));
  }, [store]);

  const { settings } = catalog;
  const price = unitPrice(catalog, s.cut, s.items);
  const stock = inStock(catalog, s.cut, s.size);

  const buy = () => {
    if (ready) store.addThisShirt();
    else {
      store.set({ step: "check", selected: null });
      router.push("/design");
    }
  };

  return (
    <section id="film" className="hm-film" aria-label="Draw on the shirt">
      <div className="hm-open">
        <Film />
        <div className="hm-stage">
          <div className="hm-tee">
            <Tee cut={s.cut} color={s.shirt} detail />
            <div className="st-area">
              <div aria-hidden="true" className="absolute -inset-px border border-dashed opacity-50" style={{ borderColor: guideInk }} />
              <div className="st-clip" aria-hidden="true">
                {!s.wiping && <PrintedItems items={s.items} shirt={s.shirt} />}
              </div>
              <svg viewBox="0 0 300 340" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" style={{ opacity: guide ? 0.55 : 0 }}>
                <g fill="none" stroke={guideInk} strokeWidth="2.6" strokeLinecap="round" strokeDasharray="1 8">
                  <path d="M25 187L51 159L59 164L75 138L88 156L101 146L150 94L171 117L179 115L202 148L228 130L244 148L252 146L275 187" />
                  <path d="M111 137A40 40 0 1 1 190 132M150 40V20M108 52L96 36M192 52L204 36M80 82L60 72M220 82L240 72" />
                  <path d="M45 206H110M124 206H186M200 206H256M70 224H140M156 224H226M100 242H200M126 260H176" />
                </g>
              </svg>
              <svg viewBox="0 0 300 340" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
                <path ref={live} d="M0 0" fill="none" stroke={s.ink} strokeWidth={s.thickness} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div
                role="img"
                data-testid="draw-area"
                aria-label="Drawing area on the shirt. By keyboard, open the studio and choose Words or Graphics."
                className="absolute inset-0 cursor-crosshair touch-none"
                {...handlers}
              />
              <div
                ref={pencil}
                className="pointer-events-none absolute inset-0 transition-transform duration-[280ms] ease-quiet"
                style={{ transform: resting ? "translate(90.7%, 63.5%)" : `translate(${s.pencilAt[0] / 3}%, ${s.pencilAt[1] / 3.4}%)` }}
              >
                <svg viewBox="0 0 300 340" aria-hidden="true" className="block h-full w-full overflow-visible">
                  <g transform="rotate(40)">
                    <PencilShape />
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="hm-w hm-buy">
        <div className="hm-title">
          <h2 className="st-h">{s.sample ? "Draw on it, or add a picture" : "This one is yours"}</h2>
          <p role="status" className="mt-1.5 leading-[1.4]">
            {s.sample ? "Yours replaces the ridge." : ready ? "We print your lines as you leave them." : "Your shirt from the studio, as you left it."}
          </p>
        </div>
        <div className="hm-ink">
          <div className="mb-2 flex h-[27px] items-center justify-between">
            <span className="font-medium">Ink</span>
            <button type="button" className="tc-link hm-undo" onClick={store.undo} disabled={!s.past.length}>
              Undo
            </button>
            <UploadButton label="Picture" className="up-quick" />
          </div>
          <div role="group" aria-label="Ink" className="-mx-1.5 flex">
            {inks.map((c) => (
              <button key={c.hex} type="button" className="st-ink" aria-label={c.name} aria-pressed={s.ink === c.hex} onClick={() => store.set({ ink: c.hex })}>
                <b style={{ background: c.hex, color: markOn(c.hex) }}>
                  {s.ink === c.hex && (
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  )}
                </b>
              </button>
            ))}
          </div>
        </div>
        <div>
          <SizePicker cut={s.cut} size={s.size} onPick={store.setSize} />
        </div>
        <div className="hm-cta">
          <p className="hm-near">
            <span>Delivery {money(settings.deliveryCents, settings.currency)}</span>
            <span>Returns {settings.returnsDays} days</span>
            <span>{stock} in stock</span>
            <Sample />
          </p>
          <p className="hm-price">
            <Money cents={price} />
            <span className="hm-cut">{productOf(catalog, s.cut).name}</span>
            <button type="button" className="hm-pick" aria-label={`Size ${s.size}. Choose a size`} onClick={goToSizes}>
              <span>Size {s.size}</span>
            </button>
          </p>
          <button type="button" className="tc-buy" onClick={buy} disabled={!stock}>
            {!stock ? "Sold out in this size" : ready ? "Add to cart" : "Check my shirt"}
          </button>
        </div>
        <div className="hm-more">
          <UploadButton />
          <button
            type="button"
            className="tc-link cursor-pointer"
            onClick={() => {
              store.set({ tool: "words", selected: null, step: "design" });
              router.push("/design");
            }}
          >
            Add words
          </button>
        </div>
        <dl className="hm-facts">
          <div>
            <dt>Delivery</dt>
            <dd>
              {money(settings.deliveryCents, settings.currency)}, {deliveryTime(settings)}
            </dd>
          </div>
          <div>
            <dt>Returns</dt>
            <dd>Within {settings.returnsDays} days</dd>
          </div>
          <div>
            <dt>In stock</dt>
            <dd>
              {stock} in size {s.size}
            </dd>
          </div>
          {settings.isSample && (
            <div className="items-center">
              <Sample>All sample figures</Sample>
            </div>
          )}
        </dl>
      </div>
    </section>
  );
}
