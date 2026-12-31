import type { ArtKey } from "./art";

/** The print area is drawn in millimetres: 300 wide, 340 tall (sample size). */
export const AREA = { width: 300, height: 340 } as const;

export type Side = "front" | "back";
export type Size = "S" | "M" | "L" | "XL" | "XXL";
export const SIZES: readonly Size[] = ["S", "M", "L", "XL", "XXL"];

export const CUT_IDS = ["regular-tee", "down-shoulder-tee", "tank-top", "nba-tee", "football-tee"] as const;
export type CutId = (typeof CUT_IDS)[number];

export type WordShape = "line" | "arch" | "bowl" | "wave" | "rise" | "round";
export type PictureLook = "none" | "pencil" | "one" | "dots";
export type PictureCrop = "whole" | "circle" | "arch";

type Placed = {
  id: number;
  side: Side;
  /** Center of the item, in millimetres from the top left of the print area. */
  x: number;
  y: number;
  /** Width in millimetres. */
  w: number;
  /** Turn in degrees. */
  r: number;
};

export type WordsItem = Placed & {
  type: "words";
  text: string;
  font: string;
  shape: WordShape;
  up?: boolean;
  outline?: boolean;
  shadow?: boolean;
  echo?: boolean;
  /** Fills the letters with this picture. */
  photoKey?: string;
  fill: string;
  ink2: string;
  style?: string;
};

export type PictureItem = Placed & {
  type: "picture";
  /** Names the picture in the customer's browser, and the upload on the server. */
  key: string;
  /** Size of the original in pixels. */
  nw: number;
  nh: number;
  fx: PictureLook;
  nobg: boolean;
  crop: PictureCrop;
  fill: string;
};

export type ArtItem = Placed & { type: "art"; key: ArtKey; fill: string; filled?: boolean };

export type Point = [number, number];
export type Stroke = { p: Point[]; c: string; w: number; m: boolean };
export type DrawItem = Placed & {
  type: "draw";
  strokes: Stroke[];
  bx: number;
  by: number;
  bw: number;
  bh: number;
  /** Still being drawn: the next line joins it. */
  fresh?: boolean;
};

export type Item = WordsItem | PictureItem | ArtItem | DrawItem;

/** Everything needed to print one shirt. */
export type Design = { cut: CutId; shirt: string; items: Item[] };
