"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CartButton, DeskHeader } from "@/components/site/header";
import { Icon, type IconName } from "@/components/ui/icon";
import { Money, Sample } from "@/components/ui/money";
import { hasBackPrint } from "@/lib/design/items";
import { deliveryTime, inStock, money, unitPrice } from "@/lib/shop";
import { useShop } from "@/shop/provider";
import type { Tool } from "@/shop/store";
import { CheckStep } from "./check-step";
import { DrawPanel, GraphicsPanel, ItemsPanel, PicturePanel, ShirtPanel, StartPanel, WordsPanel } from "./panels";
import { Stage } from "./stage";
import { TOOL_FOR } from "./use-moving";

const TOOLS: { id: Exclude<Tool, "start">; name: string; icon: IconName }[] = [
  { id: "picture", name: "Picture", icon: "picture" },
  { id: "draw", name: "Draw", icon: "draw" },
  { id: "words", name: "Words", icon: "words" },
  { id: "graphics", name: "Graphics", icon: "graphics" },
  { id: "shirt", name: "Shirt", icon: "shirt" },
  { id: "items", name: "Items", icon: "items" },
];

export function Studio() {
  const { s, store, catalog } = useShop();
  const router = useRouter();
  const [whole, setWhole] = useState(false);
  const design = s.step === "design";
  const selected = s.items.find((i) => i.id === s.selected && i.side === s.side) ?? null;

  // Undo and redo from the keyboard, except while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || /^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement).tagName)) return;
      const key = e.key.toLowerCase();
      if (key !== "z" && key !== "y") return;
      e.preventDefault();
      if (key === "y" || e.shiftKey) store.redo();
      else store.undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [store]);

  const choose = (tool: Tool) => {
    const keeps = tool === "items" || (selected && TOOL_FOR[selected.type] === tool);
    store.set({ tool, selected: keeps ? s.selected : null, erasing: false, pencilAt: tool === "draw" ? [214, 236] : [318, 232] });
  };

  const { settings } = catalog;
  const back = hasBackPrint(s.items);
  const price = unitPrice(catalog, s.cut, s.items);
  const stock = inStock(catalog, s.cut, s.size);

  return (
    <div className="st-app">
      <div className="st-desk [grid-area:head]">
        <DeskHeader tight />
      </div>
      <header className="tc-night st-phone grid-cols-[48px_1fr_auto] items-center px-1 [grid-area:head]">
        {design ? (
          <button type="button" className="tc-icon" aria-label="Back to the shop" onClick={() => router.push("/")}>
            <Icon name="back" />
          </button>
        ) : (
          <button type="button" className="tc-icon" aria-label="Back to designing" onClick={() => store.set({ step: "design" })}>
            <Icon name="back" />
          </button>
        )}
        <p className="leading-[1.2]">
          {design ? "Design your tee" : "Check your shirt"}
          <span className="block text-small text-soft">
            {design ? "Step 1 of 2" : "Step 2 of 2"}
            <span className="st-next">{design ? ", next: check" : ", next: cart"}</span>
          </span>
        </p>
        <div className="flex">
          {design && (
            <>
              <button type="button" className="tc-icon" aria-label="Undo" onClick={store.undo} disabled={!s.past.length}>
                <Icon name="undo" />
              </button>
              <button type="button" className="tc-icon" aria-label="Redo" onClick={store.redo} disabled={!s.future.length}>
                <Icon name="redo" />
              </button>
            </>
          )}
          <CartButton small />
        </div>
      </header>

      {design ? (
        <>
          <h1 className="sr-only">Design your tee</h1>
          <nav className="st-rail tc-night" aria-label="Design tools">
            {TOOLS.map((t) => (
              <button key={t.id} type="button" className="st-tool" aria-pressed={s.tool === t.id} onClick={() => choose(t.id)}>
                <i aria-hidden="true" style={{ opacity: s.tool === t.id ? 1 : 0 }} />
                <Icon name={t.icon} />
                <span>{t.name}</span>
              </button>
            ))}
          </nav>
          <section className="st-panel" aria-label="Tool options">
            {s.tool === "start" && <StartPanel />}
            {s.tool === "picture" && <PicturePanel item={selected?.type === "picture" ? selected : null} />}
            {s.tool === "draw" && <DrawPanel />}
            {s.tool === "words" && <WordsPanel item={selected?.type === "words" ? selected : null} />}
            {s.tool === "graphics" && <GraphicsPanel item={selected?.type === "art" ? selected : null} />}
            {s.tool === "shirt" && <ShirtPanel />}
            {s.tool === "items" && <ItemsPanel item={selected} />}
          </section>
          <Stage whole={whole} onWhole={() => setWhole(!whole)} />
        </>
      ) : (
        <CheckStep />
      )}

      <div className="st-buy tc-night">
        <div className="leading-[1.2]">
          <p className="text-lead whitespace-nowrap">
            <Money cents={design ? price : price * s.qty + settings.deliveryCents} />
          </p>
          <p className="mt-0.5 text-small text-soft">{design ? (back ? "front and back print" : "front print") : "with delivery"}</p>
        </div>
        <dl className="st-facts st-desk">
          <div>
            <dt>Delivery</dt>
            <dd>
              {money(settings.deliveryCents, settings.currency)}, {deliveryTime(settings)} <Sample />
            </dd>
          </div>
          <div>
            <dt>Returns</dt>
            <dd>
              Within {settings.returnsDays} days <Sample />
            </dd>
          </div>
          <div>
            <dt>In stock</dt>
            <dd>
              {stock} in size {s.size} <Sample />
            </dd>
          </div>
        </dl>
        {design ? (
          <button type="button" className="tc-buy" onClick={() => store.set({ step: "check", selected: null, erasing: false })}>
            Check my shirt
          </button>
        ) : (
          <button type="button" className="tc-buy" disabled={!stock} onClick={() => store.addThisShirt()}>
            {stock ? "Add to cart" : "Sold out in this size"}
          </button>
        )}
      </div>
    </div>
  );
}
