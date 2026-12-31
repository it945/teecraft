import { isDark, light } from "@/lib/design/colour";
import type { PictureLook } from "@/lib/design/types";

type Kept = { canvas: HTMLCanvasElement; blob: Blob | null; sent: boolean };
/** Working copies are small, so effects stay quick. The original goes to the printer untouched. */
const WORKING_SIZE = 900;

/** The customer's pictures, by name. They stay in the browser until an order needs them. */
export class PictureBox {
  private kept = new Map<string, Kept>();
  private made = new Map<string, string>();

  add(key: string, source: CanvasImageSource, width: number, height: number, blob: Blob | null) {
    const k = Math.min(1, WORKING_SIZE / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * k));
    canvas.height = Math.max(1, Math.round(height * k));
    canvas.getContext("2d")?.drawImage(source, 0, 0, canvas.width, canvas.height);
    this.kept.set(key, { canvas, blob, sent: false });
  }

  has = (key: string) => this.kept.has(key);
  blob = (key: string) => this.kept.get(key)?.blob ?? null;
  sent = (key: string) => this.kept.get(key)?.sent ?? false;
  markSent(key: string) {
    const kept = this.kept.get(key);
    if (kept) kept.sent = true;
  }
  /** After a server restart the pictures may have to be sent again. */
  forgetSent() {
    for (const kept of this.kept.values()) kept.sent = false;
  }

  async load(key: string, blob: Blob) {
    const image = await readImage(blob);
    this.add(key, image.element, image.width, image.height, blob);
  }

  /** The picture with a look applied, as an address an <img> can show. */
  url(key: string, look: PictureLook, noBackground: boolean, ink: string, small?: number): string | null {
    const name = [key, look, noBackground, ink, small].join("|");
    const ready = this.made.get(name);
    if (ready) return ready;
    const from = this.kept.get(key)?.canvas;
    if (!from) return null;
    const out = applyLook(from, look, noBackground, ink, small);
    this.made.set(name, out);
    return out;
  }
}

export type OpenedImage = { element: HTMLImageElement; width: number; height: number };

export async function readImage(blob: Blob): Promise<OpenedImage> {
  const url = URL.createObjectURL(blob);
  try {
    const element = new Image();
    element.src = url;
    await element.decode();
    return { element, width: element.naturalWidth, height: element.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function applyLook(from: HTMLCanvasElement, look: PictureLook, noBackground: boolean, ink: string, small?: number): string {
  const k = small ? small / Math.max(from.width, from.height) : 1;
  const w = Math.max(1, Math.round(from.width * k));
  const h = Math.max(1, Math.round(from.height * k));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const x = canvas.getContext("2d", { willReadFrequently: true });
  if (!x) return "";
  x.drawImage(from, 0, 0, w, h);
  const image = x.getImageData(0, 0, w, h);
  if (noBackground) clearBackground(image);
  if (look !== "none") {
    const grey = new Float32Array(w * h);
    for (let p = 0; p < grey.length; p++) grey[p] = 0.3 * image.data[p * 4] + 0.59 * image.data[p * 4 + 1] + 0.11 * image.data[p * 4 + 2];
    if (look === "dots") {
      drawDots(x, image, grey, ink);
      return canvas.toDataURL();
    }
    if (look === "pencil") sketch(image, grey, ink);
    else oneInk(image, grey, ink);
  }
  x.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

const rgb = (hex: string) => [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16));

/** Removes a plain background, starting from the edges. */
function clearBackground({ data: d, width: w, height: h }: ImageData) {
  const count = w * h;
  const seen = new Uint8Array(count);
  const queue: number[] = [];
  for (let i = 0; i < w; i++) queue.push(i, count - 1 - i);
  for (let i = 0; i < h; i++) queue.push(i * w, i * w + w - 1);
  const corners = [0, w - 1, count - w, count - 1].map((p) => [d[p * 4], d[p * 4 + 1], d[p * 4 + 2]]);
  const near = (p: number) => corners.some((c) => Math.abs(d[p * 4] - c[0]) + Math.abs(d[p * 4 + 1] - c[1]) + Math.abs(d[p * 4 + 2] - c[2]) < 66);
  while (queue.length) {
    const p = queue.pop() as number;
    if (p < 0 || p >= count || seen[p] || !near(p)) continue;
    seen[p] = 1;
    const column = p % w;
    if (column) queue.push(p - 1);
    if (column < w - 1) queue.push(p + 1);
    queue.push(p - w, p + w);
  }
  for (let p = 0; p < count; p++) if (seen[p]) d[p * 4 + 3] = 0;
}

/** Turns a photo into a pencil drawing: edges first, then hatching in the dark parts. */
function sketch({ data: d, width: w, height: h }: ImageData, grey: Float32Array, ink: string) {
  const [r, g, b] = rgb(ink);
  const reach = Math.max(2, Math.round(Math.max(w, h) / 110));
  const soft = blur(blur(grey, w, h, reach), w, h, reach);
  for (let p = 0; p < grey.length; p++) {
    const edge = Math.max(0, 1 - grey[p] / Math.max(1, soft[p]));
    const tone = Math.max(0, (110 - grey[p]) / 110) * (((p % w) + ((p / w) | 0)) % 6 < 3 ? 0.75 : 0.3);
    d[p * 4] = r;
    d[p * 4 + 1] = g;
    d[p * 4 + 2] = b;
    d[p * 4 + 3] *= Math.min(1, edge * 7 + tone);
  }
}

function blur(from: Float32Array, w: number, h: number, r: number): Float32Array {
  const across = new Float32Array(from.length);
  const out = new Float32Array(from.length);
  const span = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let sum = 0;
    for (let i = -r; i <= r; i++) sum += from[y * w + Math.min(w - 1, Math.max(0, i))];
    for (let i = 0; i < w; i++) {
      across[y * w + i] = sum / span;
      sum += from[y * w + Math.min(w - 1, i + r + 1)] - from[y * w + Math.max(0, i - r)];
    }
  }
  for (let i = 0; i < w; i++) {
    let sum = 0;
    for (let y = -r; y <= r; y++) sum += across[Math.min(h - 1, Math.max(0, y)) * w + i];
    for (let y = 0; y < h; y++) {
      out[y * w + i] = sum / span;
      sum += across[Math.min(h - 1, y + r + 1) * w + i] - across[Math.max(0, y - r) * w + i];
    }
  }
  return out;
}

function oneInk({ data: d }: ImageData, grey: Float32Array, ink: string) {
  const [r, g, b] = rgb(ink);
  const pale = !isDark(ink);
  for (let p = 0; p < grey.length; p++) {
    d[p * 4] = r;
    d[p * 4 + 1] = g;
    d[p * 4 + 2] = b;
    d[p * 4 + 3] *= Math.max(0, Math.min(1, (pale ? grey[p] - 120 : 165 - grey[p]) / 40));
  }
}

function drawDots(x: CanvasRenderingContext2D, { data: d, width: w, height: h }: ImageData, grey: Float32Array, ink: string) {
  const step = Math.max(3, Math.max(w, h) / 90);
  const pale = light(ink) > 0.3;
  const solid = new Uint8ClampedArray(grey.length);
  for (let p = 0; p < grey.length; p++) solid[p] = d[p * 4 + 3];
  x.clearRect(0, 0, w, h);
  x.fillStyle = ink;
  for (let v = -h; v < w + h; v += step) {
    for (let u = -h; u < w + h; u += step) {
      const px = (u - v) * 0.707 + w * 0.2;
      const py = (u + v) * 0.707 - h * 0.2;
      if (px < 0 || py < 0 || px >= w || py >= h) continue;
      const p = (py | 0) * w + (px | 0);
      if (!solid[p]) continue;
      const r = step * 0.72 * Math.sqrt(pale ? grey[p] / 255 : 1 - grey[p] / 255);
      if (r > 0.35) {
        x.beginPath();
        x.arc(px, py, r, 0, 7);
        x.fill();
      }
    }
  }
}

/** A small landscape, so a visitor can try the picture tools without one of their own. */
export function samplePicture(): HTMLCanvasElement {
  const w = 1600;
  const h = 1280;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const x = canvas.getContext("2d");
  if (!x) return canvas;
  const sky = x.createLinearGradient(0, 0, 0, h * 0.7);
  sky.addColorStop(0, "#9cbfb1");
  sky.addColorStop(1, "#f7ecd0");
  x.fillStyle = sky;
  x.fillRect(0, 0, w, h);
  x.fillStyle = "#d8b24a";
  x.beginPath();
  x.arc(w * 0.68, h * 0.36, h * 0.13, 0, 7);
  x.fill();
  const hill = (color: string, y: number, a: number, [p, q, r]: number[]) => {
    x.fillStyle = color;
    x.beginPath();
    x.moveTo(0, h);
    for (let i = 0; i <= 60; i++) x.lineTo((w * i) / 60, h * (y - a * Math.sin((i / 60) * 6.283 * p + q) - a * 0.4 * Math.sin((i / 60) * 6.283 * r)));
    x.lineTo(w, h);
    x.fill();
  };
  hill("#6d9384", 0.56, 0.09, [1.1, 1.2, 3.3]);
  hill("#3f7463", 0.68, 0.08, [1.4, 3.4, 2.7]);
  hill("#17644c", 0.82, 0.06, [0.9, 0.6, 3.9]);
  x.fillStyle = "#0f2e25";
  for (const [tx, ty, th] of [[0.2, 0.74, 0.2], [0.27, 0.77, 0.15], [0.82, 0.79, 0.22]]) {
    const X = w * tx;
    const Y = h * ty;
    const H = h * th;
    x.beginPath();
    x.moveTo(X, Y - H);
    x.lineTo(X + H * 0.3, Y);
    x.lineTo(X - H * 0.3, Y);
    x.fill();
    x.fillRect(X - H * 0.04, Y - 2, H * 0.08, H * 0.16);
  }
  return canvas;
}
