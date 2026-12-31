import "server-only";

/** An answer the customer can read. `fields` puts a message next to a form field. */
export type Problem = { error: string; fields?: Record<string, string> };

export const problem = (status: number, error: string, fields?: Record<string, string>) =>
  Response.json({ error, ...(fields ? { fields } : {}) } satisfies Problem, { status });

export const TOO_MANY = "That was a lot of tries in a short time. Please wait a few minutes and try again.";
export const OUR_FAULT = "Something went wrong on our side. What you entered is still here. Please try again.";

/** Reads a JSON body, or null when it is missing, broken or too large. */
export async function readJson(request: Request, maxBytes: number): Promise<unknown> {
  const text = await request.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** The public address of the site. In production it must be set, so a forged Host header cannot change it. */
export function siteUrl(request: Request, env: Record<string, string | undefined> = process.env): string {
  if (env.SITE_URL) return env.SITE_URL.replace(/\/+$/, "");
  if (env.NODE_ENV === "production" && env.DATA_SOURCE !== "sample") throw new Error("SITE_URL is not set. See docs/hostinger.md.");
  return new URL(request.url).origin;
}
