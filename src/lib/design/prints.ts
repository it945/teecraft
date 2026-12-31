import type { CutId, Item } from "./types";

/** Prints that are ready to buy, redrawn from the owner's film. */
export type Print = { id: string; name: string; about: string; cut: CutId; shirt: string; items: Item[]; spot: { x: string; y: string } };

export const PRINTS: readonly Print[] = [
  {
    id: "ridge-and-lake",
    name: "Ridge and lake",
    about: "Regular Tee, dark green",
    cut: "regular-tee",
    shirt: "#154638",
    spot: { x: "54%", y: "71%" },
    items: [
      { id: 1, type: "art", side: "front", key: "sunrays", x: 150, y: 94, w: 192, r: 0, fill: "#e8684f", filled: true },
      { id: 2, type: "art", side: "front", key: "peaks", x: 150, y: 170, w: 214, r: 0, fill: "#f4ecd8" },
    ],
  },
  {
    id: "cut-leaves",
    name: "Cut leaves",
    about: "Regular Tee, white",
    cut: "regular-tee",
    shirt: "#fbfdfc",
    spot: { x: "72.4%", y: "69%" },
    items: [{ id: 41, type: "art", side: "front", key: "leaves", x: 150, y: 172, w: 224, r: 0, fill: "#e8684f", filled: true }],
  },
  {
    id: "three-trees",
    name: "Three trees",
    about: "Regular Tee, brown",
    cut: "regular-tee",
    shirt: "#5a4a1f",
    spot: { x: "90.6%", y: "80%" },
    items: [{ id: 51, type: "art", side: "front", key: "trees", x: 150, y: 168, w: 226, r: 0, fill: "#f4ecd8" }],
  },
];

export const RIDGE = PRINTS[0];
export const printById = (id: string) => PRINTS.find((p) => p.id === id);
