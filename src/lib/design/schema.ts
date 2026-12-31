import { z } from "zod";
import { ART_KEYS, type ArtKey } from "./art";
import { SHIRT_FONTS, SHIRTS } from "./palette";
import { CUT_IDS, SIZES, type Item } from "./types";

// The server never trusts a design it is sent: every field has a type and a limit.
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const coordinate = z.number().min(-400).max(800);
const placed = {
  id: z.number().int().nonnegative(),
  side: z.enum(["front", "back"]),
  x: coordinate,
  y: coordinate,
  w: z.number().min(1).max(400),
  r: z.number().min(-360).max(360),
};
const pictureKey = z.string().regex(/^[a-f0-9-]{36}$/);
const font = z.enum(SHIRT_FONTS.map((f) => f.family) as [string, ...string[]]);

const words = z.object({
  ...placed,
  type: z.literal("words"),
  text: z.string().max(60),
  font,
  shape: z.enum(["line", "arch", "bowl", "wave", "rise", "round"]),
  up: z.boolean().optional(),
  outline: z.boolean().optional(),
  shadow: z.boolean().optional(),
  echo: z.boolean().optional(),
  photoKey: pictureKey.optional(),
  fill: hex,
  ink2: hex,
  style: z.string().max(20).optional(),
});

const picture = z.object({
  ...placed,
  type: z.literal("picture"),
  key: pictureKey,
  nw: z.number().int().min(1).max(40000),
  nh: z.number().int().min(1).max(40000),
  fx: z.enum(["none", "pencil", "one", "dots"]),
  nobg: z.boolean(),
  crop: z.enum(["whole", "circle", "arch"]),
  fill: hex,
});

const art = z.object({
  ...placed,
  type: z.literal("art"),
  key: z.enum(ART_KEYS as [ArtKey, ...ArtKey[]]),
  fill: hex,
  filled: z.boolean().optional(),
});

const point = z.tuple([coordinate, coordinate]);
const draw = z.object({
  ...placed,
  type: z.literal("draw"),
  strokes: z.array(z.object({ p: z.array(point).min(1).max(4000), c: hex, w: z.number().min(0.5).max(40), m: z.boolean() })).min(1).max(400),
  bx: coordinate,
  by: coordinate,
  bw: z.number().min(1).max(1200),
  bh: z.number().min(1).max(1200),
  fresh: z.boolean().optional(),
});

export const itemSchema = z.discriminatedUnion("type", [words, picture, art, draw]);
export const itemsSchema = z.array(itemSchema).max(40).transform((items) => items as Item[]);
export const cutSchema = z.enum(CUT_IDS);
export const sizeSchema = z.enum(SIZES as unknown as ["S", "M", "L", "XL", "XXL"]);
export const shirtColorSchema = z.enum(SHIRTS.map((s) => s.hex) as [string, ...string[]]);

/** Names of the pictures a design needs on the server. */
export const picturesIn = (items: readonly Item[]): string[] => [
  ...new Set(items.flatMap((i) => (i.type === "picture" ? [i.key] : i.type === "words" && i.photoKey ? [i.photoKey] : []))),
];
