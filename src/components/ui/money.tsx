"use client";

import { money } from "@/lib/shop";
import { useShop } from "@/shop/provider";

/** Marks a figure the owner has not confirmed yet. Shows nothing once the shop has real ones. */
export function Sample({ when, children = "sample" }: { when?: boolean; children?: string }) {
  const { catalog } = useShop();
  return (when ?? catalog.settings.isSample) ? <span className="text-small text-soft">{children}</span> : null;
}

export function Money({ cents, sample }: { cents: number; sample?: boolean }) {
  const { catalog } = useShop();
  return (
    <>
      {money(cents, catalog.settings.currency)} <Sample when={sample} />
    </>
  );
}
