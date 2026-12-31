"use client";

import { useState, type ReactNode } from "react";
import { Tee } from "@/components/shirt/tee";
import { Words } from "@/components/shirt/items";
import { Icon, type IconName } from "@/components/ui/icon";
import { Money } from "@/components/ui/money";
import { Swatches } from "@/components/ui/swatches";
import { ART_KEYS, artOf, type ArtKind } from "@/lib/design/art";
import { light } from "@/lib/design/colour";
import { onSide, sharpUpTo } from "@/lib/design/items";
import { setLetters } from "@/lib/design/letters";
import { INKS, nameOfShirt, SHIRT_FONTS, SHIRTS, WORD_SHAPES, WORD_STYLES } from "@/lib/design/palette";
import type { ArtItem, Item, PictureItem, WordsItem } from "@/lib/design/types";
import { faceOf } from "@/lib/fonts";
import { useShop } from "@/shop/provider";
import type { Tool } from "@/shop/store";
import { PlaceControls } from "./place-controls";

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="st-sec">
    <p className="st-lab">{title}</p>
    {children}
  </div>
);
const Text = ({ children, onClick }: { children: ReactNode; onClick: () => void }) => (
  <button type="button" className="tc-link cursor-pointer" onClick={onClick}>
    {children}
  </button>
);

export function StartPanel() {
  const { store } = useShop();
  const ways: { icon: IconName; title: string; about: string; tool: Tool; also?: () => void }[] = [
    { icon: "picture", title: "Add a picture", about: "From your phone or computer", tool: "picture" },
    { icon: "draw", title: "Draw with the pencil", about: "Lines are smoothed for you", tool: "draw" },
    { icon: "words", title: "Set some words", about: "Twelve word styles", tool: "words", also: () => store.addWords() },
    { icon: "graphics", title: "Choose a graphic", about: "Sport, nature, frames", tool: "graphics" },
  ];
  return (
    <>
      <h2 className="st-h">How would you like to start?</h2>
      <div className="mt-4 grid border-t border-line">
        {ways.map((w) => (
          <button
            key={w.tool}
            type="button"
            className="grid min-h-16 cursor-pointer grid-cols-[32px_1fr] items-center border-b border-line text-left"
            onClick={() => {
              store.set({ tool: w.tool, selected: null, pencilAt: w.tool === "draw" ? [214, 236] : store.state.pencilAt });
              w.also?.();
            }}
          >
            <Icon name={w.icon} />
            <span className="leading-[1.3]">
              <span className="block font-medium">{w.title}</span>
              <span className="text-small text-soft">{w.about}</span>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

export function PicturePanel({ item }: { item: PictureItem | null }) {
  const { s, store } = useShop();
  const most = item ? sharpUpTo(item) : 0;
  const soft = !!item && item.w / 10 > most;
  const look = (patch: Partial<PictureItem>) => store.edit(patch);
  return (
    <>
      <h2 className="st-h">Picture</h2>
      <div className="mt-4">
        <label className="st-file">
          <Icon name="picture" />
          <span>{s.busy ? "Preparing your picture" : item ? "Choose another picture" : "Choose a picture"}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            aria-describedby="picture-help"
            onChange={(e) => {
              void store.choosePicture(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {s.pictureError && (
          <p role="alert" className="mt-2 leading-[1.4] text-error">
            {s.pictureError}
          </p>
        )}
        <p id="picture-help" className="mt-2 text-small leading-[1.45] text-soft">
          PNG, JPG or WebP, up to 20 MB. Please use only pictures you have the right to print.
        </p>
      </div>
      {!item && (
        <div className="st-sec">
          <p className="pb-2">No picture to hand? Try the tools with ours.</p>
          <button type="button" className="st-opt w-full" onClick={() => store.placeSamplePicture()}>
            Use the sample picture
          </button>
        </div>
      )}
      {item && (
        <>
          <div className="st-sec">
            {soft ? (
              <div className="border border-second bg-accent-soft p-3">
                <p className="leading-[1.4]">
                  At {(item.w / 10).toFixed(0)} cm this picture will print soft. It is sharp up to {Math.floor(most)} cm.
                </p>
                <button type="button" className="st-opt mt-2 border-second! bg-paper!" onClick={() => store.edit({ w: Math.max(16, Math.floor(most) * 10) })}>
                  Make it {Math.floor(most)} cm
                </button>
              </div>
            ) : (
              <p className="flex items-center gap-2">
                <Icon name="check" />
                Prints sharp at this size.
              </p>
            )}
          </div>
          <Section title="Look">
            <div className="grid grid-cols-4 gap-2">
              {(["none", "pencil", "one", "dots"] as const).map((fx, n) => {
                const url = store.pictureUrl(item.key, { ...item, fx }, 150);
                return (
                  <button key={fx} type="button" className="st-opt p-1! pb-1.5! text-small!" aria-pressed={item.fx === fx} onClick={() => look({ fx })}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {url && <img src={url} alt="" className="mb-1 block aspect-square w-full object-cover" style={{ background: s.shirt }} />}
                    {["Original", "Pencil", "One ink", "Dots"][n]}
                  </button>
                );
              })}
            </div>
          </Section>
          {item.fx !== "none" && (
            <Section title="Ink">
              <Swatches label="Ink" colors={INKS} value={item.fill} onPick={(fill) => look({ fill })} any={(fill) => look({ fill })} />
            </Section>
          )}
          <Section title="Shape">
            <div className="st-g3">
              {(["whole", "circle", "arch"] as const).map((crop, n) => (
                <button key={crop} type="button" className="st-opt" aria-pressed={item.crop === crop} onClick={() => look({ crop })}>
                  {["Whole", "Circle", "Arch"][n]}
                </button>
              ))}
            </div>
            <button type="button" className="st-opt mt-2 w-full" aria-pressed={item.nobg} onClick={() => look({ nobg: !item.nobg })}>
              Remove a plain background
            </button>
          </Section>
          <PlaceControls item={item} />
        </>
      )}
    </>
  );
}

export function DrawPanel() {
  const { s, store } = useShop();
  return (
    <>
      <h2 className="st-h">Pencil</h2>
      <p className="mt-1 leading-[1.4]">
        {s.erasing ? "Touch a line with the eraser to remove it." : s.mirror ? "Draw on one side. The other side copies you." : "Draw inside the dotted frame."}
      </p>
      <div className="st-sec">
        <div className="st-g3">
          {([[2.5, "Fine", 2], [4, "Medium", 4], [8, "Bold", 8]] as const).map(([w, name, px]) => (
            <button key={name} type="button" className="st-opt grid min-h-14! content-center justify-items-center gap-1.5" aria-pressed={s.thickness === w} onClick={() => store.set({ thickness: w, erasing: false })}>
              <span aria-hidden="true" className="grid h-2.5 items-center">
                <span className="block w-10 bg-current" style={{ height: px }} />
              </span>
              {name}
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" className="st-opt" aria-pressed={s.mirror} onClick={() => store.set({ mirror: !s.mirror, erasing: false })}>
            Mirror my line
          </button>
          <button type="button" className="st-opt" aria-pressed={s.erasing} onClick={() => store.set({ erasing: !s.erasing })}>
            Eraser
          </button>
        </div>
      </div>
      <Section title="Ink">
        <Swatches label="Ink" colors={INKS} value={s.ink} onPick={(ink) => store.set({ ink })} any={(ink) => store.set({ ink })} />
      </Section>
    </>
  );
}

export function WordsPanel({ item }: { item: WordsItem | null }) {
  const { s, store } = useShop();
  const [allStyles, setAllStyles] = useState(false);
  const [allFonts, setAllFonts] = useState(false);
  const picture = [...s.items].reverse().find((i): i is PictureItem => i.type === "picture");

  return (
    <>
      {item ? (
        <>
          <label className="st-lab font-heading text-lead leading-[1.2] font-normal! text-main" htmlFor="words">
            Your words
          </label>
          <input id="words" className="st-in" type="text" maxLength={40} autoComplete="off" enterKeyHint="done" value={item.text} onChange={(e) => store.edit({ text: e.target.value }, true)} />
        </>
      ) : (
        <>
          <h2 className="st-h">Words</h2>
          <button type="button" className="st-opt mt-4 min-h-14! w-full" onClick={() => store.addWords()}>
            Add words
          </button>
        </>
      )}
      <Section title="Word style">
        <div className="st-g3">
          {WORD_STYLES.slice(0, allStyles ? 12 : 6).map((y) => {
            const look: WordsItem = {
              id: 0, type: "words", side: "front", x: 0, y: 0, w: 0, r: 0, text: item?.text.slice(0, 14) || "Sunday", font: y.font, shape: y.shape, up: y.up, outline: y.outline, shadow: y.shadow, echo: y.echo,
              photoKey: y.photo ? picture?.key : undefined, fill: item?.fill ?? "#17644c", ink2: item?.ink2 ?? "#d8b24a",
            };
            const l = setLetters(look, store.measure);
            const off = !!y.photo && !picture;
            return (
              <button
                key={y.key}
                type="button"
                className="st-opt grid h-[88px] content-between justify-items-center gap-1 px-1.5! pt-2! pb-1.5!"
                aria-label={y.name}
                aria-pressed={item?.style === y.key}
                aria-disabled={off}
                onClick={() => {
                  if (off) return store.say("Add a picture first, and it will fill the letters.");
                  const patch: Partial<WordsItem> = { style: y.key, font: y.font, shape: y.shape, up: !!y.up, outline: !!y.outline, shadow: !!y.shadow, echo: !!y.echo, photoKey: y.photo ? picture?.key : undefined };
                  if (y.shape === "round") patch.w = 200;
                  else if (item?.shape === "round") patch.w = 230;
                  if (item) store.edit(patch);
                  else store.addWords({ w: 230, ...patch });
                }}
              >
                <span className="grid h-[52px] w-full place-items-center overflow-hidden p-1" style={{ background: light(look.fill) > 0.3 ? s.shirt : "transparent" }}>
                  <span className="block w-full" style={{ maxWidth: `calc(44px * ${l.width / l.height})` }}>
                    <Words item={look} measure={store.measure} photo={look.photoKey ? store.pictureUrl(look.photoKey) : null} />
                  </span>
                </span>
                <span aria-hidden="true" className="text-[13px] leading-[1.1] font-normal">
                  {y.name}
                </span>
              </button>
            );
          })}
        </div>
        <Text onClick={() => setAllStyles(!allStyles)}>{allStyles ? "Fewer styles" : "Six more styles"}</Text>
      </Section>
      {item && (
        <>
          <Section title="Ink">
            <Swatches label="Ink" colors={INKS} value={item.fill} onPick={(fill) => store.edit({ fill })} any={(fill) => store.edit({ fill }, true)} />
          </Section>
          {(item.outline || item.shadow) && (
            <Section title="Second ink">
              <Swatches label="Second ink" colors={INKS} value={item.ink2} onPick={(ink2) => store.edit({ ink2 })} />
            </Section>
          )}
          <Section title="Lettering">
            <div className="st-g3">
              {SHIRT_FONTS.slice(0, allFonts ? 12 : 6).map((f) => (
                <button
                  key={f.family}
                  type="button"
                  className="st-opt overflow-hidden px-1! font-normal! whitespace-nowrap"
                  aria-pressed={item.font === f.family}
                  onClick={() => store.edit({ font: f.family, style: "" })}
                  style={{ fontFamily: faceOf(f.family), fontSize: { "Press Start 2P": 12, Caveat: 17, Bungee: 16 }[f.family as string] ?? 19 }}
                >
                  {f.name}
                </button>
              ))}
            </div>
            <Text onClick={() => setAllFonts(!allFonts)}>{allFonts ? "Fewer letterings" : "Six more letterings"}</Text>
          </Section>
          <Section title="Shape">
            <div className="st-g3">
              {WORD_SHAPES.map((h) => (
                <button
                  key={h.key}
                  type="button"
                  className="st-opt grid min-h-16! content-center justify-items-center gap-0.5 text-small!"
                  aria-pressed={item.shape === h.key}
                  onClick={() => store.edit({ shape: h.key, style: "", ...(h.key === "round" ? { w: 200 } : {}) })}
                >
                  <svg viewBox="0 0 48 36" width="40" height="30" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d={h.icon} />
                  </svg>
                  {h.name}
                </button>
              ))}
            </div>
            <div className="st-g3 mt-2">
              {(["outline", "shadow", "up"] as const).map((k, n) => (
                <button key={k} type="button" className="st-opt" aria-pressed={!!item[k]} onClick={() => store.edit({ [k]: !item[k], style: "" })}>
                  {["Outline", "Shadow", "Capitals"][n]}
                </button>
              ))}
            </div>
          </Section>
          <PlaceControls item={item} />
        </>
      )}
      <div className="st-sec grid gap-2">
        {item && (
          <button type="button" className="st-opt" onClick={() => store.addWords()}>
            Add more words
          </button>
        )}
        <button type="button" className="st-opt" onClick={() => store.addNameAndNumber()}>
          Name and number on the back
        </button>
      </div>
    </>
  );
}

const KINDS = ["All", "Sport", "Nature", "Everyday", "Frames"] as const satisfies readonly ("All" | ArtKind)[];

export function GraphicsPanel({ item }: { item: ArtItem | null }) {
  const { store } = useShop();
  const [kind, setKind] = useState<(typeof KINDS)[number]>("All");
  return (
    <>
      <h2 className="st-h">Graphics</h2>
      <div className="st-row my-3 gap-1!">
        {KINDS.map((k) => (
          <button key={k} type="button" className="st-opt min-w-12! px-2.5! text-[16px]!" aria-pressed={kind === k} onClick={() => setKind(k)}>
            {k}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2">
        {ART_KEYS.filter((k) => kind === "All" || artOf(k).kind === kind).map((k) => {
          const art = artOf(k);
          return (
            <button key={k} type="button" className="st-opt grid h-16 place-items-center p-2!" aria-label={art.name} onClick={() => store.addArt(k)}>
              <svg viewBox={art.viewBox} aria-hidden="true" className="block h-11 w-11">
                <path d={art.path} fill={art.filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={art.line ? 3 : art.viewBox.startsWith("-3") ? 4.5 : 9} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          );
        })}
      </div>
      {item && (
        <>
          <Section title="Ink">
            <Swatches label="Ink" colors={INKS} value={item.fill} onPick={(fill) => store.edit({ fill })} any={(fill) => store.edit({ fill }, true)} />
          </Section>
          <button type="button" className="st-opt mt-4 w-full" aria-pressed={!!item.filled} onClick={() => store.edit({ filled: !item.filled })}>
            Fill it with ink
          </button>
          <PlaceControls item={item} />
        </>
      )}
    </>
  );
}

export function ShirtPanel() {
  const { s, store, catalog } = useShop();
  return (
    <>
      <h2 className="st-h">Shirt</h2>
      <div className="mt-4">
        <p className="st-lab">Color: {nameOfShirt(s.shirt)}</p>
        <Swatches label="Shirt color" colors={SHIRTS} value={s.shirt} onPick={(shirt) => store.set({ shirt })} />
      </div>
      <Section title="Cut">
        <div className="grid gap-2">
          {catalog.products.map((p) => (
            <button
              key={p.id}
              type="button"
              className="st-opt grid min-h-16! grid-cols-[56px_1fr_auto] items-center gap-3 py-1! pr-3! pl-2! text-left"
              aria-pressed={s.cut === p.id}
              onClick={() => store.setCut(p.id)}
            >
              <span className="relative block h-14 w-[54px]">
                <Tee cut={p.id} color={s.shirt} />
              </span>
              <span>{p.name}</span>
              <span className="font-normal">
                <Money cents={p.priceCents} sample={p.isSample} />
              </span>
            </button>
          ))}
        </div>
      </Section>
    </>
  );
}

const nameOf = (i: Item) => (i.type === "words" ? i.text || "Empty words" : i.type === "picture" ? "Picture" : i.type === "draw" ? "Drawing" : artOf(i.key).name);
const KIND_OF = { words: "Words", picture: "Picture", draw: "Pencil", art: "Graphic" } as const;

export function ItemsPanel({ item }: { item: Item | null }) {
  const { s, store } = useShop();
  const layers = [...onSide(s.items, s.side)].reverse();
  return (
    <>
      <h2 className="st-h">On the {s.side}</h2>
      {!layers.length && <p className="mt-2">Nothing here yet. Add a picture, words, a graphic or a drawing.</p>}
      <ol className="mt-3 border-t border-line">
        {layers.map((i, n) => (
          <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_48px_48px] items-center border-b border-line">
            <button type="button" className="st-opt min-h-14! border-0! text-left leading-[1.25]" aria-pressed={i.id === s.selected} onClick={() => store.set({ selected: i.id })}>
              <span className="block truncate">{nameOf(i)}</span>
              <span className="text-small font-normal text-soft">{KIND_OF[i.type]}</span>
            </button>
            <button type="button" className="tc-icon" aria-label={`Move ${nameOf(i)} forward`} disabled={n === 0} onClick={() => store.forward(i.id)}>
              <Icon name="up" />
            </button>
            <button type="button" className="tc-icon" aria-label={`Remove ${nameOf(i)}`} onClick={() => store.remove(i.id)}>
              <Icon name="bin" />
            </button>
          </li>
        ))}
      </ol>
      {item && <PlaceControls item={item} />}
      {s.items.length > 0 && (
        <div className="mt-2">
          <Text onClick={() => store.clearShirt()}>Clear the whole shirt</Text>
        </div>
      )}
    </>
  );
}
