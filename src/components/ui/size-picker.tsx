"use client";

import Link from "next/link";
import { useId } from "react";
import { SIZES, type CutId, type Size } from "@/lib/design/types";
import { inStock } from "@/lib/shop";
import { useShop } from "@/shop/provider";

export function SizePicker({ cut, size, onPick }: { cut: CutId; size: Size; onPick: (size: Size) => void }) {
  const { catalog } = useShop();
  const name = useId();
  return (
    <fieldset data-sizes className="relative m-0 min-w-0 border-0 p-0">
      <legend className="pb-2 font-medium">Size: {size}</legend>
      <Link className="tc-link absolute -top-[46px] right-0" href="/#sizes">
        Size guide
      </Link>
      <div className="grid grid-cols-5 gap-1">
        {SIZES.map((id) => {
          const left = inStock(catalog, cut, id);
          return (
            <label key={id} className="tc-size">
              <input type="radio" name={name} value={id} checked={id === size} disabled={!left} onChange={() => onPick(id)} aria-label={`Size ${id}${left ? "" : ", sold out"}`} />
              <span aria-hidden="true">{id}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Moves the page and the keyboard to the sizes. */
export function goToSizes() {
  const box = [...document.querySelectorAll<HTMLElement>("[data-sizes]")].find((e) => e.offsetParent);
  const chosen = box?.querySelector<HTMLInputElement>("input:checked");
  if (!box || !chosen) return;
  chosen.focus({ preventScroll: true });
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  box.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
}
