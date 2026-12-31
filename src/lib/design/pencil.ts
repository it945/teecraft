import { AREA, type DrawItem, type Point, type Stroke } from "./types";

const mirrored = ([x, y]: Point): Point => [Math.round((AREA.width - x) * 10) / 10, y];

/** Turns the points of a finger or mouse into one smooth line. */
export function smoothLine(points: Point[], mirror = false): string {
  const one = (q: Point[]) => {
    if (q.length === 0) return "";
    if (q.length < 2) return `M${q[0].join(" ")}l.1 0`;
    let d = `M${q[0].join(" ")}`;
    for (let k = 1; k < q.length - 1; k++) {
      const midX = ((q[k][0] + q[k + 1][0]) / 2).toFixed(1);
      const midY = ((q[k][1] + q[k + 1][1]) / 2).toFixed(1);
      d += `Q${q[k].join(" ")} ${midX} ${midY}`;
    }
    return `${d}L${q[q.length - 1].join(" ")}`;
  };
  return one(points) + (mirror ? one(points.map(mirrored)) : "");
}

/** Wraps lines in one item, with a box that fits them exactly. */
export function boxStrokes(strokes: Stroke[], base: Pick<DrawItem, "id" | "side">): DrawItem {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const s of strokes) {
    for (const [px, y] of s.p) {
      for (const x of s.m ? [px, AREA.width - px] : [px]) {
        left = Math.min(left, x - s.w);
        right = Math.max(right, x + s.w);
      }
      top = Math.min(top, y - s.w);
      bottom = Math.max(bottom, y + s.w);
    }
  }
  const bw = Math.max(8, right - left);
  const bh = Math.max(8, bottom - top);
  return { ...base, type: "draw", strokes, bx: left, by: top, bw, bh, x: left + bw / 2, y: top + bh / 2, w: bw, r: 0, fresh: true };
}

/** True when the eraser at this point touches the line. */
export function touches(item: DrawItem, stroke: Stroke, [px, py]: Point): boolean {
  const scale = item.w / item.bw;
  const a = (-item.r * Math.PI) / 180;
  const dx = px - item.x;
  const dy = py - item.y;
  const x = (dx * Math.cos(a) - dy * Math.sin(a)) / scale + item.bx + item.bw / 2;
  const y = (dx * Math.sin(a) + dy * Math.cos(a)) / scale + item.by + item.bh / 2;
  return stroke.p.some(
    ([qx, qy]) => Math.hypot(qx - x, qy - y) < 9 || (stroke.m && Math.hypot(AREA.width - qx - x, qy - y) < 9),
  );
}
