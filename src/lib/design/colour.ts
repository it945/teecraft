/** Relative luminance of a #rrggbb color, from 0 (black) to 1 (white). */
export function light(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((n) => parseInt(hex.slice(n, n + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

export const isDark = (hex: string) => light(hex) < 0.3;

export function contrast(a: string, b: string): number {
  const x = light(a);
  const y = light(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** True when an ink would hardly show on this shirt. 1.5 catches dark green on dark green (1.37). */
export const faint = (ink: string, shirt: string) => contrast(ink, shirt) < 1.5;

/** The mark drawn on top of a swatch, dark on light and light on dark. */
export const markOn = (hex: string) => (isDark(hex) ? "#ffffff" : "#0f2e25");
