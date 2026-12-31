"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { Tee } from "@/components/shirt/tee";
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
      <div className="hm-in">
        <div className="hm-w max-w-none! py-12">
          <h2 id="print-title" className="hm-h2 text-white!">
            Then it stops being a drawing.
          </h2>
          <p className="hm-p">The print head passes over the shirt, and your lines become ink on cloth. One price covers every color you use.</p>
          <p className="mt-4 text-small leading-[1.45]">[MISSING: your printing method, the ink, and what the shirts are made of]</p>
        </div>
        <video ref={video} muted playsInline preload="metadata" poster="/media/print.jpg" src="/media/print.mp4" aria-label="A printer lays coral and white ink onto a dark green tee" />
      </div>
    </section>
  );
}

export function FiveShirts() {
  const { catalog } = useShop();
  return (
    <section id="cuts" className="hm-w pt-32 pb-24" aria-labelledby="cuts-title">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] items-end gap-x-16 gap-y-4">
        <h2 id="cuts-title" className="hm-h2">
          Five shirts, one print area
        </h2>
        <p className="hm-p m-0!">
          Whatever you draw fits all five. Choose the cut now, or change it later in the studio.{" "}
          <Link href="/shop" className="tc-inline">
            See every shirt
          </Link>
        </p>
      </div>
      <div className="hm-range">
        {catalog.products.map((p) => (
          <Link key={p.id} href={`/shop/${p.id}`} className="no-underline">
            <span className="relative block aspect-[800/830] w-full">
              <Tee cut={p.id} color={SHOW_COLOR[p.id]} detail />
            </span>
            <span className="mt-6 block leading-[1.35]">
              <span className="block font-medium">{p.name}</span>
              <span>
                <Money cents={p.priceCents} sample={p.isSample} />
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function SizesAndDelivery() {
  const { catalog } = useShop();
  const { settings } = catalog;
  return (
    <section className="hm-w hm-two pt-12 pb-28">
      <div id="sizes" className="scroll-mt-6">
        <h2 className="hm-h2">Find your size</h2>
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
            {SIZE_TABLE.map((row) => (
              <tr key={row.size}>
                <th scope="row" className="font-medium!">
                  {row.size}
                </th>
                <td>{row.chest} cm</td>
                <td>{row.length} cm</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-small text-soft">Sample measurements for the Regular Tee. [MISSING: your real size chart for each cut]</p>
      </div>
      <div id="order" className="scroll-mt-6">
        <Image src="/media/notebook.jpg" width={960} height={720} sizes="(max-width: 899px) 100vw, 40vw" alt="A hand drawing a ridge in a notebook with a pencil" className="block aspect-[4/3] w-full object-cover" />
        <h3 className="mt-8 font-heading text-lead leading-[1.2] text-main">Delivery</h3>
        <p className="mt-1">
          {money(settings.deliveryCents, settings.currency)} for the whole order, {deliveryTime(settings)} <Sample />
        </p>
        <h3 className="mt-6 font-heading text-lead leading-[1.2] text-main">Returns</h3>
        <p className="mt-1">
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
    <section id="questions" className="hm-w pb-32" aria-labelledby="questions-title">
      <h2 id="questions-title" className="hm-h2 mb-8!">
        Before you draw
      </h2>
      <div className="max-w-[880px] border-t border-line">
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
