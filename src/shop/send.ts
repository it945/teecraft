/** What a request to our own server came back with. */
export type Answer<T> = { ok: true; data: T } | { ok: false; error: string; fields?: Record<string, string> };

/** Posts JSON and turns every failure into a sentence the customer can act on. */
export async function post<T>(url: string, body: unknown, lost: string): Promise<Answer<T>> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return { ok: false, error: lost };
  let response: Response;
  try {
    response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    return { ok: false, error: lost };
  }
  const data = (await response.json().catch(() => null)) as (T & { error?: string; fields?: Record<string, string> }) | null;
  if (response.ok && data) return { ok: true, data };
  return { ok: false, error: data?.error ?? "Something went wrong on our side. What you entered is still here. Please try again.", fields: data?.fields };
}
