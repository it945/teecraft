import type { ClothView } from "./renderer";

export const LAMP = [-0.6, -0.52] as const;

/**
 * Lets the folds drift, the light follow the mouse, and the cloth give way under the pencil.
 * Rests while the shirt is out of sight, and for good on a device that cannot keep up.
 */
export function bringToLife(frame: HTMLElement, view: { current: ClothView }, paint: () => void) {
  let aim: readonly [number, number] = LAMP;
  let press = 0;
  let seen = false;
  let loop = 0;
  let last = 0;
  let late = 0;

  const step = (now: number) => {
    loop = seen && late <= 10 ? requestAnimationFrame(step) : 0;
    const gap = now - last;
    if (gap < 30) return; // thirty pictures a second are enough for slow cloth
    last = now;
    late = gap > 100 ? late + 1 : Math.max(0, late - 0.2);
    const { time, lamp, touch } = view.current;
    view.current = {
      ...view.current,
      time: time + Math.min(gap, 60) / 1000,
      lamp: [lamp[0] + (aim[0] - lamp[0]) * 0.07, lamp[1] + (aim[1] - lamp[1]) * 0.07],
      touch: [touch[0], touch[1], touch[2] + (press - touch[2]) * 0.2],
    };
    paint();
  };
  const eye = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (!seen || loop) return;
    last = performance.now();
    loop = requestAnimationFrame(step);
  });
  eye.observe(frame);

  const follow = (e: PointerEvent) => {
    if (!seen) return;
    if (e.pointerType === "mouse") aim = [(e.clientX / window.innerWidth) * 1.3 - 0.95, (e.clientY / window.innerHeight) * 0.7 - 0.78];
    press = 0;
    if (!e.buttons) return;
    const r = frame.getBoundingClientRect();
    const [x, y] = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    if (x < 0.24 || x > 0.76 || y < 0.1 || y > 1) return;
    press = 150;
    view.current = { ...view.current, touch: [x, y, view.current.touch[2]] };
  };
  const lift = () => void (press = 0);
  window.addEventListener("pointermove", follow, { passive: true });
  window.addEventListener("pointerdown", follow, { passive: true });
  window.addEventListener("pointerup", lift);
  window.addEventListener("pointercancel", lift);
  return () => {
    cancelAnimationFrame(loop);
    eye.disconnect();
    window.removeEventListener("pointermove", follow);
    window.removeEventListener("pointerdown", follow);
    window.removeEventListener("pointerup", lift);
    window.removeEventListener("pointercancel", lift);
  };
}
