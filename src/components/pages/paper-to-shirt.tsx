"use client";

import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";
import { PrintedItems } from "@/components/shirt/items";
import { StandingPencil } from "@/components/shirt/pencil";
import { Tee } from "@/components/shirt/tee";
import { onSide } from "@/lib/design/items";
import { RIDGE } from "@/lib/design/prints";
import type { Item } from "@/lib/design/types";
import { useShop } from "@/shop/provider";

const LEAD = "#0f2e25";

/** The same items as a pencil sketch: one color, thinner, outlines only. */
const asSketch = (items: readonly Item[]): Item[] =>
  items.map((i) => {
    if (i.type === "draw") return { ...i, strokes: i.strokes.map((s) => ({ ...s, c: LEAD, w: s.w * 0.6 })) };
    if (i.type === "words") return { ...i, fill: LEAD, ink2: LEAD };
    if (i.type === "art") return { ...i, fill: LEAD, filled: false };
    return i;
  });

/** One drawing, twice: on paper and on the shirt. The visitor drags the pencil between them. */
export function PaperToShirt() {
  const { s } = useShop();
  const [paper, setPaper] = useState(50);
  const own = !s.sample && onSide(s.items, "front").length > 0;
  const items = own ? s.items : RIDGE.items;
  const sketch = useMemo(() => asSketch(items), [items]);

  return (
    <section className="ab-top" aria-labelledby="about-title">
      <div className="ab-say">
        <h1 id="about-title" className="hm-h2">
          A shirt shop that starts with a pencil
        </h1>
        <p className="hm-p">
          TeeCraft prints shirts from your own drawings, words and pictures. You make the design on the shirt itself, so you see it in place before you order.
        </p>
        <Link href="/" className="tc-buy ab-go">
          {own ? "Back to your shirt" : "Draw on the shirt"}
        </Link>
      </div>
      <figure className="ab-fig">
        <div className="ab-cmp" style={{ "--at": `${paper}%` } as CSSProperties}>
          <div className="ab-half ab-paper" aria-hidden="true">
            <svg width="0" height="0" className="absolute">
              <filter id="pencil-line" x="-5%" y="-5%" width="110%" height="110%">
                <feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="2" seed="4" result="w" />
                <feDisplacementMap in="SourceGraphic" in2="w" scale="9" xChannelSelector="R" yChannelSelector="G" result="a" />
                <feTurbulence type="fractalNoise" baseFrequency=".028" numOctaves="2" seed="17" result="v" />
                <feDisplacementMap in="SourceGraphic" in2="v" scale="12" xChannelSelector="G" yChannelSelector="R" result="b" />
                <feComponentTransfer in="b" result="c">
                  <feFuncA type="linear" slope=".6" />
                </feComponentTransfer>
                <feMerge result="l">
                  <feMergeNode in="c" />
                  <feMergeNode in="a" />
                </feMerge>
                <feTurbulence type="fractalNoise" baseFrequency=".55 .9" numOctaves="2" seed="9" />
                <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2 1.8" result="g" />
                <feComposite in="l" in2="g" operator="in" />
              </filter>
            </svg>
            <div className="ab-tee">
              <div className="st-area">
                <div className="st-clip overflow-visible! filter-[url(#pencil-line)]">
                  <PrintedItems items={sketch} shirt="#f7fbf9" fine />
                </div>
              </div>
            </div>
          </div>
          <div className="ab-half ab-cloth" aria-hidden="true">
            <div className="ab-tee">
              <Tee cut={s.cut} color={own ? s.shirt : RIDGE.shirt} detail />
              <div className="st-area">
                <div className="st-clip">
                  <PrintedItems items={items} shirt={own ? s.shirt : RIDGE.shirt} />
                </div>
              </div>
            </div>
          </div>
          <div className="ab-edge" aria-hidden="true">
            <StandingPencil />
          </div>
          <input
            className="ab-range"
            type="range"
            min="0"
            max="100"
            value={paper}
            onChange={(e) => setPaper(Number(e.target.value))}
            aria-label="Compare the drawing on paper with the drawing on the shirt"
            aria-valuetext={paper < 12 ? "All on the shirt" : paper > 88 ? "All on paper" : `${paper} percent on paper, the rest on the shirt`}
          />
          <span className="ab-ring" aria-hidden="true" />
        </div>
        <figcaption className="ab-cap">
          {own
            ? "Your own drawing, on paper and on your shirt. Drag the pencil to compare."
            : "The ridge from our film, on paper and on a shirt. Drag the pencil to compare. When you draw your own, it appears here."}
        </figcaption>
      </figure>
    </section>
  );
}
