import { describe, expect, it } from "vitest";
import { ART_KEYS } from "@/lib/design/art";
import { contrast, faint, isDark } from "@/lib/design/colour";
import { checkShirt, freeY, heightOf, moveInside, sharpUpTo } from "@/lib/design/items";
import { setLetters, type Measure } from "@/lib/design/letters";
import { SHIRTS, WORD_SHAPES } from "@/lib/design/palette";
import { boxStrokes, smoothLine, touches } from "@/lib/design/pencil";
import { PRINTS } from "@/lib/design/prints";
import { itemsSchema, picturesIn } from "@/lib/design/schema";
import { drawShirt } from "@/lib/design/shirt";
import { CUT_IDS, type PictureItem, type WordsItem } from "@/lib/design/types";

const measure: Measure = (text) => ({ width: text.length * 60, up: 72, low: 18 });
const words = (change: Partial<WordsItem> = {}): WordsItem => ({ id: 1, type: "words", side: "front", text: "Sunday", x: 150, y: 150, w: 200, r: 0, font: "Anton", shape: "line", fill: "#ffffff", ink2: "#d8b24a", ...change });
const picture = (change: Partial<PictureItem> = {}): PictureItem => ({ id: 2, type: "picture", side: "front", key: "0b0e7a52-6d0f-4a55-9a55-0d8d8c1f0a11", nw: 1600, nh: 1200, x: 150, y: 150, w: 200, r: 0, fx: "none", nobg: false, crop: "whole", fill: "#0f2e25", ...change });

describe("colors", () => {
  it("measures contrast like WCAG", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrast("#17644c", "#ffffff")).toBeGreaterThan(4.5);
  });
  it("spots an ink that hardly shows", () => {
    expect(faint("#17644c", "#154638")).toBe(false);
    expect(faint("#0f2e25", "#154638")).toBe(true);
    expect(isDark("#154638")).toBe(true);
  });
});

describe("letters", () => {
  it.each(WORD_SHAPES.map((s) => s.key))("sets words on the shape %s", (shape) => {
    const l = setLetters(words({ shape }), measure);
    expect(l.width).toBeGreaterThan(0);
    expect(l.height).toBeGreaterThan(0);
    expect(l.path).toMatch(/^M/);
    expect(l.path).not.toMatch(/NaN|undefined|Infinity/);
  });
  it("prints capitals when asked, and a stand-in for no words", () => {
    expect(setLetters(words({ up: true }), measure).text).toBe("SUNDAY");
    expect(setLetters(words({ text: "" }), measure).text).toBe("Your words");
  });
  it("repeats short words around the badge", () => {
    expect(setLetters(words({ shape: "round", text: "Hi" }), measure).text.match(/Hi/g)?.length).toBeGreaterThan(3);
  });
});

describe("the pencil", () => {
  const stroke = { p: [[50, 60], [80, 90], [110, 60]] as [number, number][], c: "#ffffff", w: 4, m: false };
  it("smooths a line and mirrors it", () => {
    expect(smoothLine(stroke.p)).toMatch(/^M50 60Q80 90/);
    expect(smoothLine(stroke.p, true)).toContain("M250 60");
    expect(smoothLine([[10, 10]])).toBe("M10 10l.1 0");
  });
  it("wraps lines in a box that fits, mirror side included", () => {
    expect(boxStrokes([stroke], { id: 1, side: "front" })).toMatchObject({ bx: 46, by: 56, bw: 68, bh: 38 });
    expect(boxStrokes([{ ...stroke, m: true }], { id: 1, side: "front" })).toMatchObject({ bx: 46, bw: 208 });
  });
  it("erases only the line that is touched, also after the drawing moved", () => {
    const item = boxStrokes([stroke], { id: 1, side: "front" });
    expect(touches(item, stroke, [80, 90])).toBe(true);
    expect(touches(item, stroke, [200, 200])).toBe(false);
    expect(touches({ ...item, x: item.x + 100 }, stroke, [180, 90])).toBe(true);
  });
});

describe("the check before the cart", () => {
  it("passes a good shirt and reads the words back", () => {
    const checks = checkShirt([words({ up: true })], "#154638", measure);
    expect(checks.every((c) => c.ok)).toBe(true);
    expect(checks[0].text).toContain("“SUNDAY”");
  });
  it("warns about a blank shirt", () => {
    expect(checkShirt([], "#154638", measure)[0]).toMatchObject({ id: "blank", ok: false });
  });
  it("finds a picture that is too small, and offers the size that prints sharp", () => {
    const small = picture({ nw: 420, nh: 336 });
    expect(sharpUpTo(small)).toBeCloseTo(7.1);
    expect(checkShirt([small], "#154638", measure).find((c) => !c.ok)?.fix).toMatchObject({ kind: "width", w: 70 });
    // 750 pixels are sharp up to 12.7 cm: the warning and the button both say 12.
    const warning = checkShirt([picture({ nw: 750, nh: 600 })], "#154638", measure).find((c) => !c.ok);
    expect(warning?.text).toContain("sharp up to 12 cm");
    expect(warning?.fix?.label).toBe("Make it 12 cm");
  });
  it("finds what hangs over the edge, and the fix brings it inside", () => {
    const out = words({ x: 290 });
    expect(checkShirt([out], "#154638", measure).some((c) => c.fix?.kind === "inside")).toBe(true);
    expect(checkShirt([moveInside(out, measure)], "#154638", measure).every((c) => c.ok)).toBe(true);
  });
  it("finds an ink that vanishes on the shirt", () => {
    expect(checkShirt([words({ fill: "#154638" })], "#154638", measure).find((c) => !c.ok)?.fix).toMatchObject({ kind: "ink", fill: "#f4ecd8" });
  });
});

describe("placing something new", () => {
  it("starts in the middle of an empty side", () => {
    expect(freeY([], "front", { w: 200, h: 80 }, measure)).toBe(170);
    expect(freeY([words({ y: 170, side: "back" })], "front", { w: 200, h: 80 }, measure)).toBe(170);
  });
  it("keeps clear of what is there, and inside the print area", () => {
    const there = words({ y: 170 });
    const h = heightOf(there, measure);
    const y = freeY([there], "front", { w: 200, h: 80 }, measure);
    expect(Math.abs(y - 170)).toBeGreaterThanOrEqual((h + 80) / 2);
    expect(y - 40).toBeGreaterThanOrEqual(4);
    expect(y + 40).toBeLessThanOrEqual(336);
  });
  it("covers as little as possible when the shirt is full", () => {
    const y = freeY([picture({ y: 120, w: 300 })], "front", { w: 280, h: 200 }, measure);
    expect(y).toBeGreaterThan(200);
  });
});

describe("shirts", () => {
  it.each(CUT_IDS)("draws the %s in every color, front and back", (cut) => {
    for (const { hex } of SHIRTS) for (const side of ["front", "back"] as const) expect(JSON.stringify(drawShirt(cut, hex, side))).not.toMatch(/undefined|NaN/);
  });
});

describe("what the server accepts", () => {
  it("accepts every ready print and every graphic", () => {
    for (const p of PRINTS) expect(itemsSchema.safeParse(p.items).success).toBe(true);
    for (const key of ART_KEYS) expect(itemsSchema.safeParse([{ id: 1, type: "art", side: "front", key, x: 1, y: 1, w: 50, r: 0, fill: "#ffffff" }]).success).toBe(true);
  });
  it.each([
    ["an unknown font", words({ font: "Comic Sans" })],
    ["a color that is code", words({ fill: "url(javascript:alert(1))" })],
    ["a huge size", words({ w: 1e9 })],
    ["a picture name with a path", picture({ key: "../../etc/passwd" })],
    ["an unknown kind", { ...words(), type: "script" }],
  ])("refuses %s", (_, item) => {
    expect(itemsSchema.safeParse([item]).success).toBe(false);
  });
  it("lists each picture once, also the ones inside letters", () => {
    const p = picture();
    expect(picturesIn([p, { ...p, id: 3 }, words({ photoKey: "5b0e7a52-6d0f-4a55-9a55-0d8d8c1f0a22" })])).toEqual([p.key, "5b0e7a52-6d0f-4a55-9a55-0d8d8c1f0a22"]);
  });
});
