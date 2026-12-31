"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { AREA, type Item } from "@/lib/design/types";
import type { ShopStore, Tool } from "@/shop/store";

type Hold = { item: Item; turn: boolean; area: DOMRect; startX: number; startY: number; centerX: number; centerY: number; reach: number; angle: number; now: { x: number; y: number; w: number; r: number }; moved: boolean; was: boolean };

export const TOOL_FOR: Record<Item["type"], Tool> = { words: "words", picture: "picture", art: "graphics", draw: "items" };

/** Dragging, resizing and turning. The item follows the hand directly and is saved when it is let go. */
export function useMoving(store: ShopStore, area: RefObject<HTMLDivElement | null>) {
  const hold = useRef<Hold | null>(null);
  const [guide, setGuide] = useState({ x: false, y: false });

  const pick = (item: Item) => store.set({ selected: item.id, side: item.side, step: "design", tool: TOOL_FOR[item.type] });

  const grab = (e: PointerEvent<HTMLElement>, item: Item, turn: boolean) => {
    if (e.button || !area.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (turn) e.stopPropagation();
    const box = area.current.getBoundingClientRect();
    const centerX = box.left + (item.x / AREA.width) * box.width;
    const centerY = box.top + (item.y / AREA.height) * box.height;
    const dx = e.clientX - centerX;
    const dy = e.clientY - centerY;
    hold.current = {
      item, turn, area: box, startX: e.clientX, startY: e.clientY, centerX, centerY, reach: Math.max(1, Math.hypot(dx, dy)), angle: Math.atan2(dy, dx),
      now: { x: item.x, y: item.y, w: item.w, r: item.r }, moved: false, was: store.state.selected === item.id,
    };
    pick(item);
  };

  const move = (e: PointerEvent<HTMLElement>) => {
    const h = hold.current;
    if (!h || !area.current) return;
    const dx = e.clientX - h.startX;
    const dy = e.clientY - h.startY;
    if (!h.moved && Math.hypot(dx, dy) < 4) return;
    h.moved = true;
    const n = h.now;
    if (h.turn) {
      const cx = e.clientX - h.centerX;
      const cy = e.clientY - h.centerY;
      n.w = Math.max(16, Math.min(340, (h.item.w * Math.hypot(cx, cy)) / h.reach));
      const r = ((h.item.r + ((Math.atan2(cy, cx) - h.angle) * 180) / Math.PI + 540) % 360) - 180;
      const straight = Math.round(r / 90) * 90;
      n.r = Math.round(Math.abs(r - straight) < 5 ? straight : r);
    } else {
      const x = h.item.x + (dx / h.area.width) * AREA.width;
      const y = h.item.y + (dy / h.area.height) * AREA.height;
      const atX = Math.abs(x - AREA.width / 2) < 4;
      const atY = Math.abs(y - AREA.height / 2) < 4;
      n.x = Math.max(-20, Math.min(AREA.width + 20, atX ? AREA.width / 2 : x));
      n.y = Math.max(-20, Math.min(AREA.height + 20, atY ? AREA.height / 2 : y));
      if (atX !== guide.x || atY !== guide.y) setGuide({ x: atX, y: atY });
    }
    const height = `${store.heightOf({ ...h.item, w: n.w }) / 3.4}%`;
    for (const el of area.current.querySelectorAll<HTMLElement>(`[data-item="${h.item.id}"]`)) {
      el.style.left = `${n.x / 3}%`;
      el.style.top = `${n.y / 3.4}%`;
      el.style.width = `${n.w / 3}%`;
      el.style.transform = `translate(-50%, -50%) rotate(${n.r}deg)`;
      if (el.dataset.box !== undefined) el.style.height = height;
    }
  };

  const drop = (e: PointerEvent<HTMLElement>) => {
    const h = hold.current;
    if (!h) return;
    hold.current = null;
    setGuide({ x: false, y: false });
    if (h.moved) {
      store.place(h.item.id, h.now);
      return;
    }
    if (!h.was || h.turn) return;
    // A second tap in the same place reaches the item underneath.
    const px = ((e.clientX - h.area.left) / h.area.width) * AREA.width;
    const py = ((e.clientY - h.area.top) / h.area.height) * AREA.height;
    const under = store.state.items.filter((i) => i.side === store.state.side && Math.abs(px - i.x) < i.w / 2 && Math.abs(py - i.y) < store.heightOf(i) / 2);
    if (under.length > 1) pick(under[(under.findIndex((i) => i.id === h.item.id) + under.length - 1) % under.length]);
  };

  const keys = (e: KeyboardEvent, item: Item) => {
    const step = e.shiftKey ? 10 : 2;
    const by = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as Record<string, [number, number]>)[e.key];
    if (by) {
      e.preventDefault();
      store.nudge(item.id, ...by);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      store.remove(item.id);
    }
  };

  return { guide, grab, move, drop, keys };
}
