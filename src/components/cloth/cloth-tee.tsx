"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Tee } from "@/components/shirt/tee";
import type { CutId, Side } from "@/lib/design/types";
import { bringToLife, LAMP } from "./alive";
import { clothRenderer, loadCloth, type ClothView } from "./renderer";

type Props = {
  cut: CutId;
  color: string;
  side?: Side;
  /** What is printed. The folds lie over it as they lie over the cloth. */
  print?: ReactNode;
  /** Lies on the shirt without being part of it: the pencil, frames, buttons. */
  children?: ReactNode;
  /** The folds drift, the light follows the mouse, and the cloth gives way under the pencil. */
  live?: boolean;
};

/**
 * A shirt as real fabric: the drawn shirt, its print, and one layer of light over both.
 * Where a device cannot work out the light, the drawn shirt shows its own soft shading.
 */
export function ClothTee({ cut, color, side = "front", print, children, live = false }: Props) {
  const box = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<ClothView>({ cut, color, side, time: 0.6, lamp: LAMP, touch: [0.5, 0.4, 0] });
  const [lit, setLit] = useState(false);

  useEffect(() => {
    const to = canvas.current;
    view.current = { ...view.current, cut, color, side };
    if (to?.width) clothRenderer()?.draw(view.current, to);
  }, [cut, color, side]);

  useEffect(() => {
    const frame = box.current;
    const to = canvas.current;
    if (!frame || !to) return;
    to.width = 0;
    const paint = () => clothRenderer()?.draw(view.current, to) ?? false;
    let gone = false;
    let end = () => {};
    void loadCloth().then(() => {
      if (gone || !clothRenderer()) return;
      const resize = new ResizeObserver(() => {
        const width = Math.min(1200, Math.round(frame.clientWidth * Math.min(2, window.devicePixelRatio || 1)));
        if (!width || width === to.width) return;
        to.width = width;
        to.height = Math.round((width * 830) / 800);
        if (paint()) setLit(true);
      });
      resize.observe(frame);
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const rest = live && !calm ? bringToLife(frame, view, paint) : undefined;
      end = () => {
        resize.disconnect();
        rest?.();
      };
    });
    return () => {
      gone = true;
      end();
    };
  }, [live]);

  return (
    <span ref={box} className="cl" data-lit={lit}>
      <span className="cl-body">
        <Tee cut={cut} color={color} side={side} detail={!lit} plain={lit} />
        {print && <span className="st-area">{print}</span>}
        <canvas ref={canvas} className="cl-light" width={0} height={0} aria-hidden="true" />
      </span>
      {children}
    </span>
  );
}
