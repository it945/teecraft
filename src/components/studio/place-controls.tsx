"use client";

import type { Item } from "@/lib/design/types";
import { useShop } from "@/shop/provider";

/** Size, turn and order of the selected item. Every tool uses the same ones. */
export function PlaceControls({ item }: { item: Item }) {
  const { store } = useShop();
  const label = "st-lab flex! justify-between pb-0!";
  return (
    <div className="st-sec">
      <label className={label} htmlFor="item-size">
        Size <span className="font-normal">{(item.w / 10).toFixed(1)} cm wide</span>
      </label>
      <input id="item-size" type="range" min="2" max="32" step="0.5" value={Math.round(item.w) / 10} onChange={(e) => store.edit({ w: Number(e.target.value) * 10 }, true)} />
      <label className={`${label} pt-2`} htmlFor="item-turn">
        Turn <span className="font-normal">{item.r}°</span>
      </label>
      <input
        id="item-turn"
        type="range"
        min="-180"
        max="180"
        value={item.r}
        onChange={(e) => {
          const r = Number(e.target.value);
          store.edit({ r: Math.abs(r) < 3 ? 0 : r }, true);
        }}
      />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" className="st-opt" onClick={() => store.edit({ x: 150 })}>
          Center it
        </button>
        <button type="button" className="st-opt" onClick={() => store.copySelected()}>
          Make a copy
        </button>
        <button type="button" className="st-opt" onClick={() => store.forward(item.id)}>
          Bring forward
        </button>
        <button type="button" className="st-opt" onClick={() => store.remove(item.id)}>
          Remove
        </button>
      </div>
    </div>
  );
}
