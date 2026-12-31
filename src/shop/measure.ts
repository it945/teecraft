import type { Extent, Measure } from "@/lib/design/letters";
import { faceOf, weightOf } from "@/lib/fonts";

/** Used on the server and until the fonts load: close to the real widths, never exact. */
const AVERAGE: Record<string, [width: number, up: number, low: number]> = {
  Graduate: [66, 72, 12], Anton: [45, 87, 4], Pacifico: [49, 96, 32], Caveat: [42, 68, 22], Marcellus: [57, 72, 20], Bungee: [69, 72, 4],
  Rye: [62, 74, 18], Fredoka: [53, 72, 18], "Abril Fatface": [54, 74, 20], "Special Elite": [57, 72, 20], "Press Start 2P": [100, 88, 12], "Anek Latin": [50, 70, 18],
};

export const estimate: Measure = (text, font) => {
  const [width, up, low] = AVERAGE[font] ?? AVERAGE.Anton;
  return { width: Math.max(30, text.length * width), up, low };
};

/** Measures with the real fonts, and remembers the answers. */
export function createMeasure(): Measure {
  const known = new Map<string, Extent>();
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return estimate;
  return (text, font) => {
    const key = `${font}|${text}`;
    const ready = known.get(key);
    if (ready) return ready;
    context.font = `${weightOf(font)} 100px ${faceOf(font)}`;
    const m = context.measureText(text);
    const out = { width: Math.max(30, m.width), up: Math.max(40, m.actualBoundingBoxAscent || 80), low: Math.max(4, m.actualBoundingBoxDescent || 10) };
    known.set(key, out);
    return out;
  };
}
