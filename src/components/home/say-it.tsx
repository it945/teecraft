"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Words } from "@/components/shirt/items";
import { isDark } from "@/lib/design/colour";
import { setLetters } from "@/lib/design/letters";
import type { WordsItem } from "@/lib/design/types";
import { useShop } from "@/shop/provider";

type Look = Pick<WordsItem, "font" | "shape" | "up" | "outline" | "echo"> & { onDark: string; second?: string; size: number };

const LOOKS: readonly Look[] = [
  { font: "Anton", shape: "line", up: true, onDark: "#f4ecd8", size: 110 },
  { font: "Pacifico", shape: "rise", onDark: "#d8b24a", size: 135 },
  { font: "Graduate", shape: "arch", up: true, outline: true, onDark: "#ffffff", second: "#e8684f", size: 88 },
  { font: "Rye", shape: "line", onDark: "#9cbfb1", size: 64 },
  { font: "Caveat", shape: "line", onDark: "#f4ecd8", size: 105 },
  { font: "Anton", shape: "line", up: true, echo: true, onDark: "#d8b24a", size: 145 },
];

/** A visitor types a word and sees it six ways. One tap puts it on the shirt. */
export function SayIt() {
  const { s, store } = useShop();
  const router = useRouter();
  const [said, setSaid] = useState("Sunday");
  const text = said.trim() || "Your word";

  const use = ({ font, shape, up, outline, echo, onDark, second }: Look) => {
    const id = store.addWords({ text, y: 150, w: 240, font, shape, up, outline, echo, style: "", fill: isDark(s.shirt) ? onDark : "#17644c", ink2: second ?? "#d8b24a" });
    store.set({ side: "front", selected: id, step: "design" });
    router.push("/design");
  };

  return (
    <section className="hm-say hm-w" aria-labelledby="say-title">
      <div>
        <h2 id="say-title" className="hm-h2">
          Would you rather say it?
        </h2>
        <label htmlFor="say-word" className="mt-6 block">
          Type a word, then choose how it looks.
        </label>
        <input id="say-word" type="text" maxLength={20} autoComplete="off" enterKeyHint="done" value={said} onChange={(e) => setSaid(e.target.value)} />
      </div>
      <div className="hm-big">
        {LOOKS.map((look, n) => {
          const item: WordsItem = {
            ...look, type: "words", id: n, side: "front", x: 0, y: 0, w: 0, r: 0, text, fill: look.outline ? "#e8f2ed" : "#17644c", ink2: "#17644c",
          };
          const l = setLetters(item, store.measure);
          return (
            <button key={n} type="button" aria-label={`Use this style for ${text}`} onClick={() => use(look)} style={{ width: `min(100%, ${Math.round((look.size * l.width) / l.height)}px)` }}>
              <Words item={item} measure={store.measure} />
            </button>
          );
        })}
      </div>
    </section>
  );
}
