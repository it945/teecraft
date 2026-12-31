import type { WordShape, WordsItem } from "./types";

/** Size of a text set at 100 units: its width, and how far it rises and drops. */
export type Extent = { width: number; up: number; low: number };
export type Measure = (text: string, font: string) => Extent;

export type LetterPath = {
  text: string;
  width: number;
  height: number;
  /** The line the letters stand on. */
  path: string;
  /** Set for the round badge, where the letters are spread along the circle. */
  length: number | null;
  /** The star in the middle of the round badge. */
  extra: string;
};

const f = (n: number) => n.toFixed(1);

type Lettering = Pick<WordsItem, "text" | "font" | "up" | "outline" | "shadow" | "echo"> & { shape: WordShape };

/** Sets words on a line, arch, bowl, wave, slope or circle. */
export function setLetters(item: Lettering, measure: Measure): LetterPath {
  let text = item.text || "Your words";
  if (item.up) text = text.toUpperCase();

  const size = measure(text, item.font);
  const run = size.width * 1.03;
  const pad = item.outline ? 12 : 7;
  const up = size.up + pad;
  const low = size.low + pad + (item.shadow ? 8 : 0);
  const plain = { text, length: null, extra: "" };

  switch (item.shape) {
    case "arch":
    case "bowl": {
      const arch = item.shape === "arch";
      const angle = Math.min(2.1, Math.max(0.9, run / 330));
      const radius = run / angle;
      const chord = 2 * radius * Math.sin(angle / 2);
      const rise = radius * (1 - Math.cos(angle / 2));
      const width = (arch ? 2 * (radius + size.up) * Math.sin(angle / 2) : chord + 2 * size.low) + 2 * pad + 8;
      const y = arch ? up + rise : up;
      const path = `M${f((width - chord) / 2)} ${f(y)}A${f(radius)} ${f(radius)} 0 0 ${arch ? 1 : 0} ${f((width + chord) / 2)} ${f(y)}`;
      return { ...plain, width, height: up + rise + low, path };
    }
    case "wave": {
      const swing = Math.min(60, run * 0.1);
      const y = up + swing;
      const width = run * 1.06 + 40;
      const path =
        `M20 ${f(y)}C${f(20 + width * 0.16)} ${f(y - swing * 2)} ${f(width * 0.34)} ${f(y - swing * 2)} ${f(width / 2)} ${f(y)}` +
        `S${f(width * 0.82)} ${f(y + swing * 2)} ${f(width - 20)} ${f(y)}`;
      return { ...plain, width, height: y + swing + low, path };
    }
    case "rise": {
      const width = run * 0.98 + 40;
      const height = run * 0.2 + up + low;
      return { ...plain, width, height, path: `M12 ${f(height - low)}L${f(width - 20)} ${f(height - low - run * 0.2)}` };
    }
    case "round": {
      const once = `${text} • `;
      const onceWidth = measure(once, item.font).width;
      const times = Math.max(1, Math.round(1150 / onceWidth));
      const radius = Math.max(150, (onceWidth * times) / 6.283);
      const width = 2 * (radius + up);
      const c = width / 2;
      const star = radius * 0.62;
      const points = Array.from({ length: 10 }, (_, k) => {
        const r = k % 2 ? star * 0.45 : star;
        const a = (k * Math.PI) / 5;
        return `${f(c + r * Math.sin(a))} ${f(c - r * Math.cos(a))}`;
      });
      return {
        text: `${once.repeat(times).trim()} `,
        width,
        height: width,
        path: `M${f(c)} ${f(c + radius)}A${f(radius)} ${f(radius)} 0 1 1 ${f(c + 0.1)} ${f(c + radius)}`,
        length: Number(f(6.283 * radius * 0.985)),
        extra: `M${points.join("L")}Z`,
      };
    }
    case "line":
      return {
        ...plain,
        width: run + 2 * pad + 4,
        height: up + low + (item.echo ? 80 : 0),
        path: `M${pad + 2} ${f(up)}H${f(run + pad + 2)}`,
      };
  }
}
