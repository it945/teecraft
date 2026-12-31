"use client";

import { useRef } from "react";
import { ClothTee } from "@/components/cloth/cloth-tee";
import { boxHeight, boxOf, PrintedItems } from "@/components/shirt/items";
import { PencilShape } from "@/components/shirt/pencil";
import { usePencil } from "@/components/shirt/use-pencil";
import { Icon } from "@/components/ui/icon";
import { isDark } from "@/lib/design/colour";
import { describe, onSide } from "@/lib/design/items";
import { useShop } from "@/shop/provider";
import { useMoving } from "./use-moving";

export function Stage({ whole, onWhole }: { whole: boolean; onWhole: () => void }) {
  const { s, store } = useShop();
  const area = useRef<HTMLDivElement>(null);
  const { pencil, live, handlers } = usePencil(store, { wipesSample: true });
  const { guide, grab, move, drop, keys } = useMoving(store, area);

  const dark = isDark(s.shirt);
  const frameInk = dark ? "#ffffff" : "#3c564d";
  const guideInk = dark ? "#d8b24a" : "#17644c";
  const drawing = s.tool === "draw";
  const mine = onSide(s.items, s.side);

  return (
    <section
      className="st-stage tc-night tc-wall"
      aria-label="Your shirt"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void store.choosePicture(e.dataTransfer.files[0]);
      }}
    >
      <div className={whole ? "st-tee st-whole" : "st-tee"}>
        <ClothTee
          cut={s.cut}
          color={s.shirt}
          side={s.side}
          print={
            <>
              <span className="st-clip" aria-hidden="true">
                {!s.wiping && <PrintedItems items={s.items} side={s.side} shirt={s.shirt} />}
              </span>
              <svg viewBox="0 0 300 340" aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible">
                <path ref={live} d="M0 0" fill="none" stroke={s.ink} strokeWidth={s.thickness} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </>
          }
        />
        <div ref={area} className="st-area">
          <div aria-hidden="true" className="absolute -inset-px border border-dashed opacity-60" style={{ borderColor: frameInk }} />
          <svg viewBox="0 0 300 340" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
            {guide.x && <path d="M150 0V340" stroke={guideInk} strokeWidth="1.2" />}
            {guide.y && <path d="M0 170H300" stroke={guideInk} strokeWidth="1.2" />}
            {drawing && s.mirror && <path d="M150 0V340" stroke={frameInk} strokeWidth="1.2" strokeDasharray="3 5" />}
          </svg>
          {!drawing &&
            mine.map((i) => {
              const on = i.id === s.selected;
              return (
                <button
                  key={i.id}
                  type="button"
                  className="st-box"
                  data-item={i.id}
                  data-box=""
                  aria-label={`${describe(i)}. Drag to move, or use the arrow keys.`}
                  aria-pressed={on}
                  onPointerDown={(e) => grab(e, i, false)}
                  onPointerMove={move}
                  onPointerUp={drop}
                  onPointerCancel={drop}
                  onKeyDown={(e) => keys(e, i)}
                  onClick={(e) => e.detail === 0 && store.set({ selected: i.id })}
                  style={{ ...boxOf(i), height: boxHeight(i, store.measure) }}
                >
                  <span aria-hidden="true" className="absolute -inset-1 border-[1.5px]" style={{ borderColor: frameInk, opacity: on ? 1 : 0 }} />
                  {on && (
                    <span className="st-turn" aria-hidden="true" onPointerDown={(e) => grab(e, i, true)} onPointerMove={move} onPointerUp={drop}>
                      <span className="h-[18px] w-[18px] border-[1.5px] border-ink bg-accent" />
                    </span>
                  )}
                </button>
              );
            })}
          {drawing && (
            <div
              role="img"
              data-testid="draw-area"
              aria-label="Drawing area. Use a mouse, pen or finger. To add something by keyboard, choose Words or Graphics."
              className="absolute inset-0 cursor-crosshair touch-none"
              {...handlers}
            />
          )}
          <div
            ref={pencil}
            className="pointer-events-none absolute inset-0 transition-transform duration-[280ms] ease-quiet"
            style={{ transform: `translate(${s.pencilAt[0] / 3}%, ${s.pencilAt[1] / 3.4}%)` }}
          >
            <svg viewBox="0 0 300 340" aria-hidden="true" className="block h-full w-full overflow-visible">
              {/* The eraser is the other end of the same pencil. */}
              <g transform={s.erasing ? "rotate(220) translate(-330 0)" : "rotate(40)"}>
                <PencilShape />
              </g>
            </svg>
            {!drawing && (
              <button
                type="button"
                aria-label="Pick up the pencil"
                onClick={() => store.set({ tool: "draw", selected: null, erasing: false, pencilAt: [214, 236] })}
                className="pointer-events-auto absolute top-0 left-0 h-[30%] min-h-12 w-[34%] min-w-12 cursor-pointer"
              />
            )}
          </div>
        </div>
      </div>
      <div className="st-desk absolute top-4 left-4 flex">
        <button type="button" className="tc-icon" aria-label="Undo" onClick={store.undo} disabled={!s.past.length}>
          <Icon name="undo" />
        </button>
        <button type="button" className="tc-icon" aria-label="Redo" onClick={store.redo} disabled={!s.future.length}>
          <Icon name="redo" />
        </button>
      </div>
      <div role="group" aria-label="Side of the shirt" className="st-side">
        {(["front", "back"] as const).map((side) => (
          <button key={side} type="button" className="st-opt min-w-14" aria-pressed={s.side === side} onClick={() => store.set({ side, selected: null })}>
            {side === "front" ? "Front" : "Back"}
          </button>
        ))}
      </div>
      <button type="button" className="st-opt st-zoom" onClick={onWhole} aria-label={whole ? "Close up" : "Whole shirt"}>
        <Icon name="zoom" />
        <span className="st-desk">{whole ? "Close up" : "Whole shirt"}</span>
      </button>
    </section>
  );
}
