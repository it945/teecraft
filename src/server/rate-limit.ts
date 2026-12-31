import "server-only";

type Window = { count: number; until: number };
const windows = new Map<string, Window>();

/** Allows `most` requests per visitor in `minutes`. Kept in memory, which is enough for one server. */
export function allowed(request: Request, what: string, most: number, minutes: number, now = Date.now()): boolean {
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const key = `${what}:${visitor}`;
  if (windows.size > 5000) for (const [k, w] of windows) if (w.until < now) windows.delete(k);
  const w = windows.get(key);
  if (!w || w.until < now) {
    windows.set(key, { count: 1, until: now + minutes * 60_000 });
    return true;
  }
  w.count += 1;
  return w.count <= most;
}
