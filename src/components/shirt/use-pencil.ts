"use client";

import { useRef, type PointerEvent } from "react";
import { smoothLine } from "@/lib/design/pencil";
import { AREA, type Point } from "@/lib/design/types";
import type { ShopStore } from "@/shop/store";

function pointAt(e: PointerEvent<HTMLElement>): Point {
  const r = e.currentTarget.getBoundingClientRect();
  const x = Math.max(0, Math.min(AREA.width, ((e.clientX - r.left) / r.width) * AREA.width));
  const y = Math.max(0, Math.min(AREA.height, ((e.clientY - r.top) / r.height) * AREA.height));
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}

/**
 * Drawing with a mouse, pen or finger. While the line is drawn it is written straight
 * to the page, so it keeps up with the hand; the store hears about it when it is done.
 */
export function usePencil(store: ShopStore, { wipesSample }: { wipesSample: boolean }) {
  const pencil = useRef<HTMLDivElement>(null);
  const live = useRef<SVGPathElement>(null);
  const line = useRef<Point[] | null>(null);

  const follow = (p: Point) => {
    if (!pencil.current) return;
    pencil.current.style.transition = "none";
    pencil.current.style.transform = `translate(${p[0] / 3}%, ${p[1] / 3.4}%)`;
  };

  const down = (e: PointerEvent<HTMLElement>) => {
    if (e.button) return;
    const p = pointAt(e);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    line.current = [p];
    follow(p);
    if (store.state.erasing) store.eraseAt(p);
    else if (wipesSample) store.set((s) => ({ wiping: s.sample, pencilAt: p }));
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    if (!line.current) return;
    const p = pointAt(e);
    const last = line.current[line.current.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 2.5) return;
    line.current.push(p);
    follow(p);
    if (store.state.erasing) store.eraseAt(p);
    else live.current?.setAttribute("d", smoothLine(line.current, store.state.mirror));
  };
  const up = () => {
    const points = line.current;
    if (!points) return;
    line.current = null;
    if (pencil.current) pencil.current.style.transition = "";
    live.current?.setAttribute("d", "M0 0");
    // A tap on the sample is not a drawing yet.
    if (store.state.wiping && points.length < 3) store.set({ wiping: false, pencilAt: [272, 216] });
    else if (store.state.erasing) store.set({ pencilAt: points[points.length - 1] });
    else store.finishLine(points, true);
  };

  return { pencil, live, handlers: { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up } };
}
