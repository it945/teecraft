"use client";

import { useId, type CSSProperties } from "react";
import { artOf } from "@/lib/design/art";
import { heightOf } from "@/lib/design/items";
import { setLetters, type Measure } from "@/lib/design/letters";
import { smoothLine } from "@/lib/design/pencil";
import type { ArtItem, DrawItem, Item, PictureItem, Side, WordsItem } from "@/lib/design/types";
import { faceOf, weightOf } from "@/lib/fonts";
import { useShop } from "@/shop/provider";

export type PictureUrl = (key: string, item?: Pick<PictureItem, "fx" | "nobg" | "fill">, small?: number) => string | null;

/** Where an item sits, as parts of the print area. */
export const boxOf = (item: Item): CSSProperties => ({
  left: `${item.x / 3}%`,
  top: `${item.y / 3.4}%`,
  width: `${item.w / 3}%`,
  transform: `translate(-50%, -50%) rotate(${item.r}deg)`,
});
export const boxHeight = (item: Item, measure: Measure) => `${heightOf(item, measure) / 3.4}%`;

export function Words({ item, measure, photo }: { item: WordsItem; measure: Measure; photo?: string | null }) {
  const id = useId();
  const l = setLetters(item, measure);
  const type = { fontSize: 100, fontFamily: faceOf(item.font), fontWeight: weightOf(item.font) };
  const along = { href: `#${id}`, textAnchor: l.length ? ("start" as const) : ("middle" as const), startOffset: l.length ? "0" : "50%" };
  const ink = photo ? `url(#${id}p)` : item.fill;
  return (
    <svg viewBox={`0 0 ${l.width.toFixed(1)} ${l.height.toFixed(1)}`} className="block h-auto w-full overflow-visible">
      <defs>
        <path id={id} d={l.path} />
        {photo && (
          <pattern id={`${id}p`} patternUnits="userSpaceOnUse" width={l.width} height={l.height}>
            <image href={photo} width={l.width} height={l.height} preserveAspectRatio="xMidYMid slice" />
          </pattern>
        )}
      </defs>
      {item.echo &&
        [80, 40].map((y, n) => (
          <text key={y} {...type} transform={`translate(0 ${y})`} fill="none" stroke={item.fill} strokeWidth="3" opacity={n ? 0.65 : 0.35}>
            <textPath {...along}>{l.text}</textPath>
          </text>
        ))}
      {item.shadow && (
        <text {...type} transform="translate(7 8)" fill={item.ink2} stroke={item.ink2} strokeWidth="3" strokeLinejoin="round" textLength={l.length ?? undefined}>
          <textPath {...along}>{l.text}</textPath>
        </text>
      )}
      <text
        {...type}
        fill={ink}
        stroke={item.outline ? item.ink2 : "none"}
        strokeWidth={item.outline ? 9 : 0}
        strokeLinejoin="round"
        paintOrder="stroke"
        textLength={l.length ?? undefined}
      >
        <textPath {...along}>{l.text}</textPath>
      </text>
      {l.extra && <path d={l.extra} fill={ink} />}
    </svg>
  );
}

function Picture({ item, url }: { item: PictureItem; url: string | null }) {
  if (!url) return null;
  const ratio = item.crop === "circle" ? "1" : item.crop === "arch" ? "4 / 5" : `${item.nw} / ${item.nh}`;
  const clipPath = item.crop === "circle" ? "circle(50%)" : item.crop === "arch" ? "inset(0 round 999px 999px 0 0)" : "none";
  // A data address made in this browser: there is no file for next/image to work on.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" draggable={false} className="block w-full object-cover" style={{ aspectRatio: ratio, clipPath }} />;
}

function Graphic({ item, shirt, fine }: { item: ArtItem; shirt: string; fine: boolean }) {
  const art = artOf(item.key);
  const width = Number(art.viewBox.split(" ")[2]);
  return (
    <svg viewBox={art.viewBox} className="block h-auto w-full overflow-visible">
      {art.knockout && <path d={art.knockout} fill={shirt} />}
      <path
        d={art.path}
        fill={item.filled ? item.fill : "none"}
        fillRule="evenodd"
        stroke={item.fill}
        strokeWidth={(art.line ?? width / (item.filled ? 60 : 24)) * (fine ? 0.5 : 1)}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Drawing({ item }: { item: DrawItem }) {
  return (
    <svg viewBox={[item.bx, item.by, item.bw, item.bh].join(" ")} className="block h-auto w-full overflow-visible">
      {item.strokes.map((s, n) => (
        <path key={n} d={smoothLine(s.p, s.m)} fill="none" stroke={s.c} strokeWidth={s.w} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

type PrintedProps = {
  items: readonly Item[];
  side?: Side;
  shirt: string;
  pictureUrl?: PictureUrl;
  /** Half the line width, for a pencil sketch. */
  fine?: boolean;
};

/** Everything printed on one side of a shirt. */
export function PrintedItems({ items, side = "front", shirt, pictureUrl, fine = false }: PrintedProps) {
  const { store } = useShop();
  const url = pictureUrl ?? store.pictureUrl;
  return items
    .filter((i) => i.side === side)
    .map((i) => (
      <span key={i.id} className="st-item" data-item={i.id} style={boxOf(i)}>
        {i.type === "words" && <Words item={i} measure={store.measure} photo={i.photoKey ? url(i.photoKey) : null} />}
        {i.type === "picture" && <Picture item={i} url={url(i.key, i)} />}
        {i.type === "art" && <Graphic item={i} shirt={shirt} fine={fine} />}
        {i.type === "draw" && <Drawing item={i} />}
      </span>
    ));
}
