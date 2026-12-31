"use client";

import { useEffect, useState } from "react";
import { ShirtView } from "@/components/shirt/shirt-view";
import type { OrderLine } from "@/db";
import { artOf } from "@/lib/design/art";
import { heightOf, onSide } from "@/lib/design/items";
import { INKS, nameOfShirt } from "@/lib/design/palette";
import { picturesIn } from "@/lib/design/schema";
import type { Item } from "@/lib/design/types";
import { money } from "@/lib/shop";
import { useShop } from "@/shop/provider";

const ink = (hex: string) => `${INKS.find((i) => i.hex === hex)?.name ?? "Own color"} ${hex}`;
const cm = (mm: number) => (mm / 10).toFixed(1);

function about(i: Item): string {
  if (i.type === "words") {
    const extras = [i.outline && `outline ${ink(i.ink2)}`, i.shadow && `shadow ${ink(i.ink2)}`, i.echo && "echo", i.photoKey && "filled with a picture"].filter(Boolean);
    return [`Words “${i.up ? i.text.toUpperCase() : i.text}”`, i.font, ink(i.fill), ...extras].join(", ");
  }
  if (i.type === "picture") return ["Picture", `${i.nw} × ${i.nh} pixels`, i.crop !== "whole" && `${i.crop} shape`, i.fx !== "none" && `${{ pencil: "pencil", one: "one ink", dots: "dots" }[i.fx]} look in ${ink(i.fill)}`, i.nobg && "background removed"].filter(Boolean).join(", ");
  if (i.type === "art") return `Graphic “${artOf(i.key).name}”, ${ink(i.fill)}${i.filled ? ", filled" : ""}`;
  return `Drawing, ${[...new Set(i.strokes.map((s) => ink(s.c)))].join(" and ")}`;
}

/** Everything needed to print an order: each shirt front and back, with sizes in centimetres and the original pictures. */
export function PrintSheet({ token, lines, currency }: { token: string; lines: OrderLine[]; currency: string }) {
  const { store } = useShop();
  const [, arrived] = useState(0);

  useEffect(() => {
    let gone = false;
    for (const key of picturesIn(lines.flatMap((l) => l.items))) {
      if (store.pictures.has(key)) continue;
      void fetch(`/api/uploads/${key}?order=${token}`)
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("missing"))))
        .then((blob) => store.pictures.load(key, blob))
        .then(() => !gone && arrived((n) => n + 1))
        .catch(() => undefined);
    }
    return () => {
      gone = true;
    };
  }, [store, token, lines]);

  return lines.map((l, n) => {
    const pictures = picturesIn(l.items);
    return (
      <article key={n} className="mt-4 border-t border-line py-6">
        <h3 className="text-lead leading-[1.25]">
          {l.quantity} × {l.productName}, {nameOfShirt(l.shirtColor).toLowerCase()}, size {l.size}
        </h3>
        <p className="mt-1 text-soft">
          {l.designName || (l.items.length ? "The customer’s own design" : "Plain, nothing to print")}, {money(l.unitCents, currency)} each
        </p>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          {(["front", "back"] as const).map((side) => {
            const items = onSide(l.items, side);
            return (
              <div key={side} className="min-w-0">
                <div className="bg-paper p-4">
                  <div className="relative aspect-[800/830] w-full">
                    <ShirtView cut={l.productId} shirt={l.shirtColor} items={l.items} side={side} detail />
                  </div>
                </div>
                <h4 className="mt-3 font-medium">{side === "front" ? "Front" : "Back"}</h4>
                {items.length ? (
                  <ol className="mt-1 grid list-decimal gap-2 pl-5 leading-[1.4]">
                    {items.map((i) => (
                      <li key={i.id} className="[overflow-wrap:anywhere]">
                        {about(i)}
                        <span className="block text-small text-soft">
                          {cm(i.w)} × {cm(heightOf(i, store.measure))} cm. Center {cm(i.x)} cm from the left and {cm(i.y)} cm from the top of the print area{i.r ? `, turned ${i.r}°` : ""}.
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-soft">Nothing to print</p>
                )}
              </div>
            );
          })}
        </div>
        {pictures.map((key, k) => (
          <a key={key} href={`/api/uploads/${key}?order=${token}&download=1`} className="hm-line mt-6 mr-3">
            {pictures.length === 1 ? "Download the picture at full size" : `Download picture ${k + 1} at full size`}
          </a>
        ))}
      </article>
    );
  });
}
