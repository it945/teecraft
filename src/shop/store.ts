import { artOf } from "@/lib/design/art";
import { isDark } from "@/lib/design/colour";
import { describe, freeY, heightOf, moveInside, type CheckFix } from "@/lib/design/items";
import type { Measure } from "@/lib/design/letters";
import { boxStrokes, touches } from "@/lib/design/pencil";
import { RIDGE, type Print } from "@/lib/design/prints";
import { picturesIn } from "@/lib/design/schema";
import { SIZES, type ArtItem, type CutId, type DrawItem, type Item, type PictureItem, type Point, type Side, type Size, type WordsItem } from "@/lib/design/types";
import type { AddressField, AddressForm, Errors, NoteField, NoteForm } from "@/lib/forms";
import { inStock, type Catalog } from "@/lib/shop";
import { recall, remember } from "./keep";
import { createMeasure, estimate } from "./measure";
import { PictureBox, readImage, samplePicture } from "./pictures";

export type Tool = "start" | "picture" | "draw" | "words" | "graphics" | "shirt" | "items";
export type CartLine = { id: number; cut: CutId; shirt: string; items: Item[]; design: string; size: Size; qty: number };
type Snapshot = { items: Item[]; sample: boolean };
type Toast = { text: string; undo: boolean; shown: boolean };

export type ShopState = {
  // the shirt being made
  items: Item[];
  /** True while the shirt still shows our ridge and not the customer's work. */
  sample: boolean;
  shirt: string;
  cut: CutId;
  size: Size;
  qty: number;
  past: Snapshot[];
  future: Snapshot[];
  // the studio
  side: Side;
  selected: number | null;
  tool: Tool;
  step: "design" | "check";
  ink: string;
  thickness: number;
  mirror: boolean;
  erasing: boolean;
  pencilAt: Point;
  /** The first line wipes the sample away while it is being drawn. */
  wiping: boolean;
  busy: boolean;
  pictureError: string;
  // the cart and the forms
  cart: CartLine[];
  cartOpen: boolean;
  removed: CartLine[] | null;
  address: AddressForm;
  addressErrors: Errors<AddressField>;
  note: NoteForm;
  noteErrors: Errors<NoteField>;
  toast: Toast;
  /** Raised when fonts or pictures arrive, so drawings are set again. */
  loaded: number;
  /** False until the browser's own memory has been read. */
  restored: boolean;
};

type Kept = Pick<ShopState, "items" | "sample" | "shirt" | "cut" | "size" | "cart" | "address" | "note">;
const KEPT = ["items", "sample", "shirt", "cut", "size", "cart", "address", "note"] as const satisfies readonly (keyof Kept)[];

const REST: Point = [318, 232];
/** Asks for a free place on the shirt. */
const FREE = Number.NaN;
const round = (n: number) => Math.round(n * 10) / 10;

export function firstState(): ShopState {
  return {
    items: RIDGE.items, sample: true, shirt: RIDGE.shirt, cut: RIDGE.cut, size: "M", qty: 1, past: [], future: [],
    side: "front", selected: null, tool: "start", step: "design", ink: "#f4ecd8", thickness: 4, mirror: false, erasing: false, pencilAt: REST,
    wiping: false, busy: false, pictureError: "", cart: [], cartOpen: false, removed: null, address: {}, addressErrors: {}, note: {}, noteErrors: {},
    toast: { text: "", undo: false, shown: false }, loaded: 0, restored: false,
  };
}

/**
 * Everything the customer has made or entered, in one place. The pages read it with
 * useShop() and change it only through these methods, so nothing is lost between pages.
 */
export class ShopStore {
  state: ShopState = firstState();
  readonly pictures = new PictureBox();
  measure: Measure = estimate;

  private listeners = new Set<() => void>();
  private lastId = 100;
  private typing: ReturnType<typeof setTimeout> | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private catalog: Catalog) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  read = () => this.state;

  set(change: Partial<ShopState> | ((s: ShopState) => Partial<ShopState> | null)) {
    const patch = typeof change === "function" ? change(this.state) : change;
    if (!patch) return;
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) listener();
    if (this.state.restored && KEPT.some((k) => k in patch)) this.save();
  }

  setCatalog(catalog: Catalog) {
    this.catalog = catalog;
  }

  // ---- starting up and remembering

  /** Reads what this browser remembers, then waits for the fonts. */
  async start() {
    const kept = await recall<Kept>("work");
    if (kept) {
      const all = [...kept.items, ...kept.cart.flatMap((l) => l.items)];
      await Promise.all(
        picturesIn(all).map(async (key) => {
          const blob = await recall<Blob>(`picture:${key}`);
          if (blob) await this.pictures.load(key, blob).catch(() => undefined);
        }),
      );
      // A picture the browser has dropped cannot be printed, so its item goes too.
      const usable = (items: Item[]) => items.filter((i) => i.type !== "picture" || this.pictures.has(i.key));
      this.lastId = Math.max(this.lastId, ...all.map((i) => i.id), ...kept.cart.map((l) => l.id));
      this.state = { ...this.state, ...kept, items: usable(kept.items), cart: kept.cart.map((l) => ({ ...l, items: usable(l.items) })) };
    }
    this.measure = createMeasure();
    this.set((s) => ({ restored: true, loaded: s.loaded + 1 }));
    await document.fonts?.ready;
    this.fontsArrived();
  }

  /** Measures again. Called whenever a lettering has finished loading. */
  fontsArrived = () => {
    this.measure = createMeasure();
    this.set((s) => ({ loaded: s.loaded + 1 }));
  };

  private save() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => void this.saveNow(), 300);
  }
  saveNow() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    return remember("work", Object.fromEntries(KEPT.map((k) => [k, this.state[k]])));
  }

  private nextId = () => ++this.lastId;

  say(text: string, undo = false) {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.set({ toast: { text, undo, shown: true } });
    this.toastTimer = setTimeout(() => this.set((s) => ({ toast: { ...s.toast, shown: false } })), undo ? 7000 : 3600);
  }

  // ---- changing the shirt, with undo

  commit(change: (items: Item[], s: ShopState) => Item[], extra: Partial<ShopState> = {}) {
    this.set((s) => {
      const items = change(s.items, s);
      if (items === s.items) return extra;
      return { items, sample: false, past: [...s.past.slice(-49), { items: s.items, sample: s.sample }], future: [], ...extra };
    });
  }

  /** Changes the selected item. While someone types or slides, all the steps count as one. */
  edit(patch: Partial<WordsItem> | Partial<PictureItem> | Partial<ArtItem> | Partial<DrawItem>, continuous = false) {
    const change = (items: Item[], s: ShopState) => items.map((i) => (i.id === s.selected ? ({ ...i, ...patch } as Item) : i));
    if (continuous && this.typing) this.set((s) => ({ items: change(s.items, s), sample: false }));
    else this.commit(change);
    if (this.typing) clearTimeout(this.typing);
    this.typing = continuous ? setTimeout(() => (this.typing = null), 900) : null;
  }

  add(item: Omit<WordsItem, "id" | "side"> | Omit<PictureItem, "id" | "side"> | Omit<ArtItem, "id" | "side">, extra: Partial<ShopState> = {}): number {
    const id = this.nextId();
    this.commit(
      (items, s) => {
        // What the customer adds takes the place of our sample instead of covering it.
        const rest = s.sample ? [] : items;
        const made = { ...item, id, side: s.side } as Item;
        if (Number.isNaN(item.y)) made.y = freeY(rest, s.side, { w: made.w, h: this.heightOf(made) }, this.measure);
        return made.type === "picture" ? [made, ...rest] : [...rest, made];
      },
      { selected: id, ...extra },
    );
    return id;
  }

  undo = () => {
    this.typing = null;
    this.set((s) => {
      const last = s.past.at(-1);
      if (!last) return null;
      return { ...last, past: s.past.slice(0, -1), future: [{ items: s.items, sample: s.sample }, ...s.future], selected: null, toast: { ...s.toast, shown: false } };
    });
  };
  redo = () =>
    this.set((s) => {
      const next = s.future[0];
      if (!next) return null;
      return { ...next, future: s.future.slice(1), past: [...s.past, { items: s.items, sample: s.sample }], selected: null };
    });

  remove(id: number) {
    const item = this.state.items.find((i) => i.id === id);
    if (!item) return;
    this.commit((items) => items.filter((i) => i.id !== id), { selected: null });
    this.say(`Removed ${describe(item)}.`, true);
  }
  copySelected() {
    const item = this.state.items.find((i) => i.id === this.state.selected);
    if (!item) return;
    const id = this.nextId();
    const copy = { ...item, id, x: Math.min(280, item.x + 16), y: Math.min(320, item.y + 20), ...(item.type === "draw" ? { fresh: false } : {}) } as Item;
    this.commit((items) => [...items, copy], { selected: id });
  }
  /** Moves an item one step nearer, past the next one on the same side. */
  forward(id: number) {
    this.commit((items) => {
      const at = items.findIndex((i) => i.id === id);
      const next = items.findIndex((i, n) => n > at && i.side === items[at]?.side);
      if (at < 0 || next < 0) return items;
      const out = items.slice();
      out.splice(next, 0, out.splice(at, 1)[0]);
      return out;
    });
  }
  clearShirt() {
    this.commit(() => [], { selected: null, tool: "start" });
    this.say("The shirt is blank again.", true);
  }
  /** Back to our ridge, for a new shirt. */
  startAgain = () =>
    this.set({ items: RIDGE.items, sample: true, shirt: RIDGE.shirt, cut: RIDGE.cut, past: [], future: [], selected: null, side: "front", qty: 1, step: "design", tool: "start", ink: "#f4ecd8" });
  loadPrint(print: Print) {
    this.commit(() => print.items.map((i) => ({ ...i, id: this.nextId() })), { shirt: print.shirt, cut: print.cut, side: "front", selected: null, tool: "items", step: "design" });
  }

  addWords(patch: Partial<WordsItem> = {}) {
    const dark = isDark(this.state.shirt);
    return this.add(
      {
        type: "words", text: "Your words", x: 150, y: FREE, w: 220, r: 0, font: "Anton", shape: "line", up: true,
        fill: dark ? "#ffffff" : "#17644c", ink2: "#d8b24a", style: "poster", ...patch,
      },
      { tool: "words" },
    );
  }
  addNameAndNumber() {
    const fill = isDark(this.state.shirt) ? "#ffffff" : "#17644c";
    const name = this.nextId();
    const base = { type: "words", side: "back", x: 150, r: 0, font: "Graduate", up: true, fill, ink2: "#d8b24a" } as const;
    this.commit(
      (items, s) => [
        ...(s.sample ? [] : items.filter((i) => i.side !== "back")),
        { ...base, id: name, text: "Your name", y: 48, w: 220, shape: "arch" },
        { ...base, id: this.nextId(), text: "7", y: 196, w: 150, shape: "line", outline: true },
      ],
      { side: "back", selected: name, tool: "words" },
    );
    this.say("Name and number placed on the back.", true);
  }
  addArt(key: ArtItem["key"]) {
    const art = artOf(key);
    this.add(
      { type: "art", key, x: 150, y: FREE, r: 0, w: art.kind === "Frames" ? 210 : art.line ? 170 : 100, filled: !!art.filled, fill: isDark(this.state.shirt) ? "#ffffff" : "#0f2e25" },
      { tool: "graphics" },
    );
  }

  // ---- pictures: opened in the browser, sent only with an order

  async choosePicture(file: File | undefined) {
    if (!file) return;
    const kind = (file.type.split("/")[1] || file.name.split(".").pop() || "").toUpperCase().slice(0, 12);
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) {
      this.set({ tool: "picture", pictureError: `This is a ${kind} file. Please choose a PNG, JPG or WebP picture.` });
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      this.set({ tool: "picture", pictureError: `This picture is ${Math.round(file.size / 1048576)} MB. The limit is 20 MB, so please save a smaller copy.` });
      return;
    }
    this.set({ busy: true, pictureError: "", tool: "picture" });
    try {
      const image = await readImage(file);
      this.placePicture(image.element, image.width, image.height, file);
    } catch {
      this.set({ busy: false, pictureError: "We could not open this picture. Please save it as a PNG or JPG and try again." });
    }
  }
  placeSamplePicture() {
    const canvas = samplePicture();
    canvas.toBlob((blob) => blob && this.placePicture(canvas, canvas.width, canvas.height, blob), "image/jpeg", 0.92);
  }
  private placePicture(source: CanvasImageSource, nw: number, nh: number, blob: Blob) {
    const key = crypto.randomUUID();
    this.pictures.add(key, source, nw, nh, blob);
    void remember(`picture:${key}`, blob);
    const w = Math.min(200, (230 * nw) / nh);
    this.add(
      { type: "picture", key, nw, nh, x: 150, y: FREE, w: round(w), r: 0, fx: "none", nobg: false, crop: "whole", fill: isDark(this.state.shirt) ? "#f4ecd8" : "#0f2e25" },
      { busy: false, pictureError: "", tool: "picture" },
    );
  }
  pictureUrl = (key: string, item?: Pick<PictureItem, "fx" | "nobg" | "fill">, small?: number) =>
    this.pictures.url(key, item?.fx ?? "none", item?.nobg ?? false, item?.fx && item.fx !== "none" ? item.fill : "#0f2e25", small);

  /** Sends the full-size pictures these shirts need. */
  async sendPictures(items: Item[]): Promise<void> {
    for (const key of picturesIn(items)) {
      const blob = this.pictures.blob(key);
      if (this.pictures.sent(key) || !blob) continue;
      const answer = await fetch(`/api/uploads?id=${key}`, { method: "POST", body: blob });
      if (!answer.ok) throw new Error(((await answer.json().catch(() => null)) as { error?: string } | null)?.error ?? "Your picture did not reach us. Please try again.");
      this.pictures.markSent(key);
    }
  }

  // ---- the pencil

  finishLine(points: Point[], replaceSample: boolean) {
    const id = this.nextId();
    this.commit(
      (items, s) => {
        const stroke = { p: points, c: s.ink, w: s.thickness, m: s.mirror };
        const open = items.find((i): i is DrawItem => i.type === "draw" && i.side === s.side && !!i.fresh);
        if (open && !s.sample) return items.map((i) => (i === open ? boxStrokes([...open.strokes, stroke], open) : i));
        return [...(s.sample && replaceSample ? [] : items), boxStrokes([stroke], { id, side: s.side })];
      },
      { pencilAt: points[points.length - 1], selected: null, wiping: false },
    );
  }
  eraseAt(point: Point) {
    this.commit((items, s) => {
      let changed = false;
      const out = items.flatMap((i) => {
        if (i.type !== "draw" || i.side !== s.side) return [i];
        const left = i.strokes.filter((k) => !touches(i, k, point));
        if (left.length === i.strokes.length) return [i];
        changed = true;
        if (!left.length) return [];
        return [i.fresh ? boxStrokes(left, i) : { ...i, strokes: left }];
      });
      return changed ? out : items;
    });
  }

  // ---- moving things

  place(id: number, at: { x: number; y: number; w: number; r: number }) {
    this.commit((items) => items.map((i) => (i.id === id ? ({ ...i, x: round(at.x), y: round(at.y), w: round(at.w), r: at.r, ...(i.type === "draw" ? { fresh: false } : {}) } as Item) : i)));
  }
  nudge(id: number, dx: number, dy: number) {
    this.commit((items) => items.map((i) => (i.id === id ? { ...i, x: i.x + dx, y: i.y + dy } : i)), { selected: id });
  }
  heightOf = (item: Item) => heightOf(item, this.measure);

  fix(fix: CheckFix) {
    this.commit((items) =>
      items.map((i) => {
        if (i.id !== fix.id) return i;
        if (fix.kind === "width") return { ...i, w: fix.w };
        if (fix.kind === "inside") return moveInside(i, this.measure);
        return { ...i, fill: fix.fill } as Item;
      }),
    );
  }

  // ---- size, cut and cart

  setCut(cut: CutId) {
    this.set((s) => {
      const size = inStock(this.catalog, cut, s.size) ? s.size : (SIZES.find((z) => inStock(this.catalog, cut, z)) ?? s.size);
      return { cut, size, qty: Math.max(1, Math.min(s.qty, inStock(this.catalog, cut, size))) };
    });
  }
  setSize = (size: Size) => this.set((s) => ({ size, qty: Math.max(1, Math.min(s.qty, inStock(this.catalog, s.cut, size))) }));
  setQty = (qty: number) => this.set((s) => ({ qty: Math.max(1, Math.min(inStock(this.catalog, s.cut, s.size), qty)) }));

  inCart = (cut: CutId, size: Size) => this.state.cart.reduce((n, l) => n + (l.cut === cut && l.size === size ? l.qty : 0), 0);
  /** How many more of this shirt can go in the cart. */
  room = (cut: CutId, size: Size) => Math.max(0, inStock(this.catalog, cut, size) - this.inCart(cut, size));

  addToCart(line: Omit<CartLine, "id">): boolean {
    const room = this.room(line.cut, line.size);
    if (room < line.qty) {
      this.set({ cartOpen: true });
      this.say(room ? `Only ${room} more in size ${line.size}.` : `All the shirts we have in size ${line.size} are in your cart.`);
      return false;
    }
    this.set((s) => {
      const same = s.cart.find((l) => l.cut === line.cut && l.shirt === line.shirt && l.size === line.size && l.design === line.design && JSON.stringify(l.items) === JSON.stringify(line.items));
      const cart = same ? s.cart.map((l) => (l === same ? { ...l, qty: l.qty + line.qty } : l)) : [...s.cart, { ...line, id: this.nextId() }];
      return { cart, cartOpen: true, removed: null, step: "design" };
    });
    return true;
  }
  /** Adds the shirt being made. */
  addThisShirt() {
    const s = this.state;
    return this.addToCart({ cut: s.cut, shirt: s.shirt, items: s.items, design: s.sample ? RIDGE.name : "", size: s.size, qty: s.qty });
  }
  changeLine(id: number, by: number) {
    this.set((s) => ({
      cart: s.cart.map((l) => (l.id === id ? { ...l, qty: Math.max(1, by > 0 && !this.room(l.cut, l.size) ? l.qty : l.qty + by) } : l)),
    }));
  }
  removeLine = (id: number) => this.set((s) => ({ removed: s.cart, cart: s.cart.filter((l) => l.id !== id) }));
  putBack = () => this.set((s) => (s.removed ? { cart: s.removed, removed: null } : null));
  emptyCart = () => this.set((s) => (s.cart.length ? { cart: [], removed: null, cartOpen: false } : null));
}
