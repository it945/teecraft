import { drawShirt } from "@/lib/design/shirt";
import type { CutId, Side } from "@/lib/design/types";
import folds from "./folds.webp";
import { LIGHT, VERTEX } from "./light";

/** The shirt is drawn in a box of 800 by 830 that starts 20 from the top. */
const BOX = { width: 800, height: 830, top: 20 } as const;



export type ClothView = {
  cut: CutId;
  side: Side;
  color: string;
  time: number;
  /** Where the light comes from, left to right and top to bottom, from -1 to 1. */
  lamp: readonly [number, number];
  /** Where the cloth is pressed, as parts of the shirt, and how hard. */
  touch: readonly [number, number, number];
};

/** Mirrored or not, and which set of folds it is nearer to. */
const LIE: Record<CutId, readonly [number, number]> = {
  "regular-tee": [0, 0.42],
  "down-shoulder-tee": [1, 0.85],
  "tank-top": [0, 0.95],
  "nba-tee": [1, 0.3],
  "football-tee": [0, 0.05],
};

const rgb = (hex: string) => [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16) / 255) as [number, number, number];

class ClothRenderer {
  private canvas = document.createElement("canvas");
  private gl: WebGLRenderingContext;
  private light: WebGLProgram;
  private shapes = new Map<string, WebGLTexture>();
  lost = false;

  constructor(map: TexImageSource) {
    // A device that would work this out on its processor gets the drawn shirt instead: it stays quick.
    const gl = this.canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
    if (!gl || !gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision) throw new Error("No cloth on this device");
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    if (info && /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))) throw new Error("No graphics chip");
    this.gl = gl;
    this.canvas.addEventListener("webglcontextlost", () => (this.lost = true));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.clearColor(0, 0, 0, 0);
    // Two ways a shirt can lie, one above the other. A living shirt moves slowly between them.
    this.texture(1);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, map);
    this.light = this.program(LIGHT);
    gl.useProgram(this.light);
    ["shape", "folds"].forEach((name, unit) => gl.uniform1i(this.at(name), unit));
  }

  private program(fragment: string) {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("No shader");
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn("The cloth could not be prepared:", gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, "p");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "The cloth could not be prepared");
    return program;
  }
  private at = (name: string) => this.gl.getUniformLocation(this.light, name);

  private texture(unit: number) {
    const { gl } = this;
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  }

  /** The outline of a cut in red, and the same outline, soft, in green: its slope rounds the edges. */
  private shape(cut: CutId, side: Side) {
    const { gl } = this;
    const key = `${cut} ${side}`;
    const known = this.shapes.get(key);
    gl.activeTexture(gl.TEXTURE0);
    if (known) return gl.bindTexture(gl.TEXTURE_2D, known);
    const c = document.createElement("canvas");
    [c.width, c.height] = [BOX.width, BOX.height];
    const x = c.getContext("2d");
    if (!x) throw new Error("No canvas");
    const d = drawShirt(cut, "#ffffff", side);
    const body = new Path2D(d.body);
    x.fillStyle = "#000";
    x.fillRect(0, 0, c.width, c.height);
    x.translate(0, -BOX.top);
    x.globalCompositeOperation = "lighter";
    x.fillStyle = "#f00";
    x.fill(body);
    // Only the shadow of a shirt that stands outside the picture falls into it.
    x.save();
    x.translate(-2000, 0);
    [x.shadowColor, x.shadowBlur, x.shadowOffsetX] = ["#0f0", 44, 2000];
    x.fillStyle = "#000";
    x.fill(body);
    x.restore();
    const t = this.texture(0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    this.shapes.set(key, t);
  }

  /** Draws the light for one shirt and copies it to that shirt's own canvas. */
  draw(view: ClothView, to: HTMLCanvasElement) {
    const { gl, canvas } = this;
    const { width, height } = to;
    const x = to.getContext("2d");
    if (!x || !width || !height || this.lost) return false;
    if (canvas.width !== width || canvas.height !== height) [canvas.width, canvas.height] = [width, height];
    gl.viewport(0, 0, width, height);
    this.shape(view.cut, view.side);
    gl.uniform3f(this.at("dye"), ...rgb(view.color));
    gl.uniform2f(this.at("lamp"), ...view.lamp);
    gl.uniform3f(this.at("touch"), ...view.touch);
    gl.uniform1f(this.at("time"), view.time);
    gl.uniform2f(this.at("lie"), ...LIE[view.cut]);
    gl.uniform2f(this.at("grid"), width * 1.9, Math.min(1, Math.max(0, (width - 380) / 300)));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    x.clearRect(0, 0, width, height);
    // The picture is worked out upside down.
    x.save();
    x.scale(1, -1);
    x.drawImage(canvas, 0, -height);
    x.restore();
    return true;
  }
}

let map: HTMLImageElement | null = null;
let shared: ClothRenderer | null | undefined;
let losses = 0;
let loading: Promise<void> | undefined;

/** One renderer for every shirt on the page. Null where the device cannot draw cloth, or while the folds are on their way. */
export function clothRenderer(): ClothRenderer | null {
  if (!map) return null;
  if (shared?.lost) shared = ++losses > 3 ? null : undefined;
  if (shared === undefined) {
    try {
      shared = new ClothRenderer(map);
    } catch {
      shared = null;
    }
  }
  return shared;
}

/** Fetches the folds, once. They are worked out beforehand by scripts/bake-folds.mjs. */
export function loadCloth(): Promise<void> {
  loading ??= new Promise((done) => {
    if (!("WebGLRenderingContext" in window)) return done();
    const picture = new Image();
    picture.onload = () => {
      map = picture;
      done();
    };
    picture.onerror = () => done();
    picture.src = folds.src;
  });
  return loading;
}
