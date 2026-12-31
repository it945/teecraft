"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { ClothTee } from "@/components/cloth/cloth-tee";
import { Icon } from "@/components/ui/icon";
import { Money, Sample } from "@/components/ui/money";
import type { CutId } from "@/lib/design/types";
import { deliveryTime, money, SIZE_TABLE } from "@/lib/shop";
import { useShop } from "@/shop/provider";

export const SHOW_COLOR: Record<CutId, string> = {
  "regular-tee": "#9cbfb1",
  "down-shoulder-tee": "#fbfdfc",
  "tank-top": "#d8b24a",
  "nba-tee": "#17644c",
  "football-tee": "#fbfdfc",
};

export function PrintSection() {
  const video = useRef<HTMLVideoElement>(null);

  // Plays once, when it comes into view. With reduced motion the still picture stays.
  useEffect(() => {
    const v = video.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const eye = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        eye.disconnect();
        v.muted = true;
        void v.play().catch(() => undefined);
      },
      { threshold: 0.35 },
    );
    eye.observe(v);
    return () => eye.disconnect();
  }, []);

  return (
    <section className="hm-print hm-dark" aria-labelledby="print-title">
      <div>
        <h2 id="print-title" className="hm-h1 text-white!">
          Then it stops being a drawing.
        </h2>
        <p className="hm-p">The print head passes over the shirt, and your lines become ink on cloth. One price covers every color you use.</p>
        <p className="mt-4 text-small leading-[1.45]">[MISSING: your printing method, the ink, and what the shirts are made of]</p>
      </div>
      <video ref={video} muted playsInline preload="metadata" poster="/media/print.jpg" src="/media/print.mp4" aria-label="A printer lays coral and white ink onto a dark green tee" />
    </section>
  );
}

export function FiveShirts() {
  const { catalog } = useShop();
  return (
    <section id="cuts" className="hm-w hm-cuts" aria-labelledby="cuts-title">
      <div className="grid items-end gap-x-16 gap-y-5 desk:grid-cols-[8fr_5fr]">
        <h2 id="cuts-title" className="hm-h1">
          Five shirts, one print area
        </h2>
        <p className="hm-p m-0!">
          Whatever you draw fits all five. Choose the cut now, or change it later in the studio.{" "}
          <Link href="/shop" className="tc-inline">
            See every shirt
          </Link>
        </p>
      </div>
      <ul className="hm-lineup">
        {catalog.products.map((p) => (
          <li key={p.id}>
            <Link href={`/shop/${p.id}`}>
              <span className="hm-one">
                <ClothTee cut={p.id} color={SHOW_COLOR[p.id]} />
              </span>
              <span className="hm-name">
                <b className="block font-medium">{p.name}</b>
                <Money cents={p.priceCents} sample={p.isSample} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const LARGEST = SIZE_TABLE[SIZE_TABLE.length - 1];

/** The visitor picks a size, and the shirt beside the table grows or shrinks to it. */
export function SizeGuide() {
  const { s, store } = useShop();
  const row = SIZE_TABLE.find((x) => x.size === s.size) ?? SIZE_TABLE[0];
  const grow = row.length / LARGEST.length;
  // The numbers keep their own size while the shirt changes.
  const still = { transform: `scale(${(1 / grow).toFixed(4)})`, transformBox: "fill-box", transformOrigin: "center", transition: "transform var(--fade)" } as const;
  return (
    <section id="sizes" className="hm-w hm-fit" aria-labelledby="sizes-title">
      <div>
        <h2 id="sizes-title" className="hm-h1">
          Find your size
        </h2>
        <p className="hm-p">Lay a tee you like flat and measure it. Match the two numbers.</p>
        <table className="hm-tab">
          <thead>
            <tr>
              <th scope="col">Size</th>
              <th scope="col">Chest, flat</th>
              <th scope="col">Length</th>
            </tr>
          </thead>
          <tbody>
            {SIZE_TABLE.map((x) => (
              <tr key={x.size} data-on={x.size === s.size}>
                <th scope="row">
                  <button type="button" aria-label={`Choose size ${x.size}`} aria-pressed={x.size === s.size} onClick={() => store.setSize(x.size)}>
                    {x.size}
                  </button>
                </th>
                <td>{x.chest} cm</td>
                <td>{x.length} cm</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-small text-soft">Sample measurements for the Regular Tee. [MISSING: your real size chart for each cut]</p>
      </div>
      <div className="hm-rule" aria-hidden="true">
        <div style={{ "--grow": grow.toFixed(4) } as CSSProperties}>
          <ClothTee cut="regular-tee" color="#fbfdfc">
            <svg viewBox="0 20 800 830" className="absolute inset-0 h-full w-full overflow-visible">
              <g fill="none" stroke="#17644c" strokeWidth="3">
                <path d="M200 330H600M200 316V344M600 316V344" />
                <path d="M306 64V822M292 64H320M292 822H320" strokeDasharray="none" />
              </g>
              <g fill="#17644c" textAnchor="middle">
                <text x="456" y="312" style={still}>
                  {row.chest} cm
                </text>
                <text x="388" y="610" style={still}>
                  {row.length} cm
                </text>
              </g>
            </svg>
          </ClothTee>
        </div>
      </div>
    </section>
  );
}

export function DeliveryAndReturns() {
  const { settings } = useShop().catalog;
  return (
    <section id="order" className="hm-order" aria-label="Delivery and returns">
      <Image src="/media/notebook.jpg" width={760} height={600} sizes="(max-width: 899px) 100vw, 54vw" alt="A hand drawing a ridge in a notebook with a pencil" />
      <div>
        <h2 className="hm-h2">Delivery</h2>
        <p>
          {money(settings.deliveryCents, settings.currency)} for the whole order, {deliveryTime(settings)} <Sample />
        </p>
        <h2 className="hm-h2 mt-12!">Returns</h2>
        <p>
          Within {settings.returnsDays} days <Sample />. [MISSING: whether a shirt printed for one person can come back]
        </p>
      </div>
    </section>
  );
}

function Question({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="hm-q">
      <summary>
        {title}
        <span className="hm-plus" aria-hidden="true">
          <Icon name="plus" />
        </span>
      </summary>
      <p>{children}</p>
    </details>
  );
}

export function Questions() {
  return (
    <section id="questions" className="hm-w hm-asked" aria-labelledby="questions-title">
      <h2 id="questions-title" className="hm-h1">
        Before you draw
      </h2>
      <div className="border-t border-line">
        <Question title="Do I need to draw well?">
          No. The studio smooths your line, and can mirror it so both sides match. You can also use a photo, a word or a graphic.
        </Question>
        <Question title="Can I use a photo from my phone?">
          Yes: PNG, JPG or WebP. The studio tells you the largest size that still prints sharp. Please use only pictures you have the right to print.
        </Question>
        <Question title="Can I order just one shirt?">Yes, this shop lets you order one. [MISSING: whether you want a smallest order]</Question>
        <Question title="What if I spot a mistake after paying?">
          Before the cart, a check step reads your words back and shows the front and back. [MISSING: how long after paying an order can still be changed]
        </Question>
      </div>
    </section>
  );
}
