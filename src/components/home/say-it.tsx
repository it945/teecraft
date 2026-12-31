"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Words } from "@/components/shirt/items";
import { isDark } from "@/lib/design/colour";
import { setLetters } from "@/lib/design/letters";
import type { WordsItem } from "@/lib/design/types";
import { useShop } from "@/shop/provider";

type Look = Pick<WordsItem, "font" | "shape" | "up" | "outline" | "echo"> & { onDark: string; second?: string };

/** Three rows of two. On the wall each row fills the full width. */
const LOOKS: readonly (readonly Look[])[] = [
  [
    { font: "Anton", shape: "line", up: true, onDark: "#f4ecd8" },
    { font: "Pacifico", shape: "rise", onDark: "#d8b24a" },
  ],
  [
    { font: "Graduate", shape: "arch", up: true, outline: true, onDark: "#ffffff", second: "#e8684f" },
    { font: "Rye", shape: "line", onDark: "#9cbfb1" },
  ],
  [
    { font: "Caveat", shape: "line", onDark: "#f4ecd8" },
    { font: "Anton", shape: "line", up: true, echo: true, onDark: "#d8b24a" },
  ],
];

/** A visitor types a word and it fills the wall six ways, in real print inks. One tap puts it on the shirt. */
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
    <section className="hm-say" aria-labelledby="say-title">
      <div className="hm-w hm-ask">
        <h2 id="say-title" className="hm-h1 text-white!">
          Would you rather say it?
        </h2>
        <div>
          <label htmlFor="say-word" className="block">
            Type a word, then choose how it looks.
          </label>
          <input id="say-word" type="text" maxLength={20} autoComplete="off" enterKeyHint="done" value={said} onChange={(e) => setSaid(e.target.value)} />
        </div>
      </div>
      <div className="hm-w hm-wall">
        {LOOKS.map((row, y) => (
          <div key={y}>
            {row.map((look, x) => {
              const item: WordsItem = { ...look, type: "words", id: x, side: "front", x: 0, y: 0, w: 0, r: 0, text, fill: look.onDark, ink2: look.second ?? "#0f2e25" };
              const l = setLetters(item, store.measure);
              // Width shared by shape: both words of a row end up equally tall.
              return (
                <button key={x} type="button" aria-label={`Use this style for ${text}`} onClick={() => use(look)} style={{ flex: `${(l.width / l.height).toFixed(3)} 1 0` }}>
                  <Words item={item} measure={store.measure} />
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
