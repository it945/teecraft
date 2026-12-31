import { artOf } from "./art";
import { faint, isDark } from "./colour";
import { setLetters, type Measure } from "./letters";
import { AREA, type Item, type PictureItem, type Side } from "./types";

/** Pixels per inch below which a picture prints soft. Sample value: confirm it with the printer. */
export const SHARP_PPI = 150;

/** Height of an item in millimetres. */
export function heightOf(item: Item, measure: Measure): number {
  switch (item.type) {
    case "words": {
      const l = setLetters(item, measure);
      return (item.w * l.height) / l.width;
    }
    case "picture":
      if (item.crop === "circle") return item.w;
      if (item.crop === "arch") return item.w * 1.25;
      return (item.w * item.nh) / item.nw;
    case "art": {
      const [, , vw, vh] = artOf(item.key).viewBox.split(" ").map(Number);
      return (item.w * vh) / vw;
    }
    case "draw":
      return (item.w * item.bh) / item.bw;
  }
}

/** The widest a picture can be, in centimetres, and still print sharp. */
export const sharpUpTo = (p: Pick<PictureItem, "nw">) => Math.floor((p.nw / SHARP_PPI) * 25.4) / 10;

export const hasBackPrint = (items: readonly Pick<Item, "side">[]) => items.some((i) => i.side === "back");
export const onSide = (items: readonly Item[], side: Side) => items.filter((i) => i.side === side);

export function describe(item: Item): string {
  switch (item.type) {
    case "words":
      return `“${item.text || "empty words"}”`;
    case "picture":
      return "your picture";
    case "draw":
      return "your drawing";
    case "art":
      return `the ${artOf(item.key).name.toLowerCase()}`;
  }
}

export type CheckFix =
  | { kind: "width"; id: number; w: number; label: string }
  | { kind: "inside"; id: number; label: string }
  | { kind: "ink"; id: number; fill: string; label: string };
export type Check = { id: string; ok: boolean; text: string; fix?: CheckFix };

/** Looks over a shirt before it goes in the cart. */
export function checkShirt(items: readonly Item[], shirt: string, measure: Measure): Check[] {
  const out: Check[] = [];
  if (!items.length) {
    out.push({ id: "blank", ok: false, text: "The shirt is blank. You can order it plain, or go back and add something." });
  }
  const words = items.filter((i) => i.type === "words" && i.text.trim());
  if (words.length) {
    const list = words.map((i) => (i.type === "words" ? `“${i.up ? i.text.toUpperCase() : i.text}”` : "")).join(", ");
    out.push({ id: "words", ok: true, text: `Please read your words once more: ${list}. We print them as typed.` });
  }
  for (const item of items) {
    if (item.type === "picture") {
      const most = sharpUpTo(item);
      const cm = (item.w / 10).toFixed(0);
      out.push(
        item.w / 10 > most
          ? {
              id: `sharp-${item.id}`,
              ok: false,
              text: `Your picture is ${cm} cm wide and will print soft. It is sharp up to ${Math.floor(most)} cm.`,
              fix: { kind: "width", id: item.id, w: Math.max(16, Math.floor(most) * 10), label: `Make it ${Math.floor(most)} cm` },
            }
          : { id: `sharp-${item.id}`, ok: true, text: `Your picture prints sharp at ${cm} cm wide.` },
      );
    }
    const h = heightOf(item, measure);
    const outside =
      item.x - item.w / 2 < -6 || item.x + item.w / 2 > AREA.width + 6 || item.y - h / 2 < -6 || item.y + h / 2 > AREA.height + 6;
    if (outside) {
      out.push({
        id: `inside-${item.id}`,
        ok: false,
        text: `Part of ${describe(item)} is outside the print area and will be cut off.`,
        fix: { kind: "inside", id: item.id, label: "Move it inside" },
      });
    }
    const inked =
      item.type === "art" || (item.type === "words" && !item.photoKey) || (item.type === "picture" && item.fx !== "none");
    if (inked && faint(item.fill, shirt)) {
      out.push({
        id: `ink-${item.id}`,
        ok: false,
        text: `The ink of ${describe(item)} is close to the shirt color and will hardly show.`,
        fix: { kind: "ink", id: item.id, fill: isDark(shirt) ? "#f4ecd8" : "#0f2e25", label: "Change the ink" },
      });
    }
  }
  return out;
}

/** The height at which a new item covers the least of what is already there, as near the middle as it can be. */
export function freeY(items: readonly Item[], side: Side, size: { w: number; h: number }, measure: Measure): number {
  const taken = onSide(items, side).map((i) => {
    const h = heightOf(i, measure);
    return { left: i.x - i.w / 2, right: i.x + i.w / 2, top: i.y - h / 2, bottom: i.y + h / 2 };
  });
  const middle = AREA.height / 2;
  const left = (AREA.width - size.w) / 2;
  const covers = (y: number) =>
    taken.reduce((sum, t) => {
      const across = Math.min(t.right, left + size.w) - Math.max(t.left, left);
      const down = Math.min(t.bottom, y + size.h / 2) - Math.max(t.top, y - size.h / 2);
      return sum + Math.max(0, across) * Math.max(0, down);
    }, 0);
  let best = middle;
  let least = covers(middle);
  // Steps outward from the middle, so the nearest free place wins.
  for (let step = 5; step <= middle; step += 5) {
    for (const y of [middle - step, middle + step]) {
      if (y - size.h / 2 < 4 || y + size.h / 2 > AREA.height - 4) continue;
      const covered = covers(y);
      if (covered < least) [best, least] = [y, covered];
    }
  }
  return best;
}

/** Shrinks and moves an item until it fits the print area. */
export function moveInside<T extends Item>(item: T, measure: Measure): T {
  const h = heightOf(item, measure);
  const k = Math.min(1, (AREA.width - 4) / item.w, (AREA.height - 4) / h);
  const w = item.w * k;
  const H = h * k;
  return {
    ...item,
    w,
    x: Math.max(w / 2, Math.min(AREA.width - w / 2, item.x)),
    y: Math.max(H / 2, Math.min(AREA.height - H / 2, item.y)),
  };
}
