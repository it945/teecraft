import { beforeEach, describe, expect, it, vi } from "vitest";
import { hashPassword, passwordMatches, setupCodeMatches, setupRule } from "@/server/admin";

const jar = new Map<string, string>();
const options: Record<string, unknown>[] = [];
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined),
    set: (k: string, v: string, o: Record<string, unknown>) => (jar.set(k, v), options.push(o)),
    delete: (k: string) => jar.delete(k),
  }),
}));

let visitor = 0;
const send = async (path: "setup" | "sign-in" | string, body: unknown, type = "application/json") => {
  const request = new Request(`http://localhost/api/admin/${path}`, { method: "POST", body: JSON.stringify(body), headers: { "content-type": type, "x-forwarded-for": `10.0.0.${visitor}` } });
  if (path === "setup") return (await import("@/app/api/admin/setup/route")).POST(request);
  if (path === "sign-in") return (await import("@/app/api/admin/sign-in/route")).POST(request);
  return (await import("@/app/api/admin/[action]/route")).POST(request, { params: Promise.resolve({ action: path }) });
};
const owner = { name: "Owner", email: "Owner@example.com", password: "a-test-password", code: "" };

beforeEach(() => {
  visitor += 1;
  jar.clear();
  options.length = 0;
  vi.unstubAllEnvs();
  delete (globalThis as { teecraftData?: unknown }).teecraftData;
});

describe("passwords", () => {
  it("are stored as a salted hash that only the right password matches", async () => {
    const [a, b] = await Promise.all([hashPassword("a-test-password"), hashPassword("a-test-password")]);
    expect(a).not.toBe(b);
    expect(a).not.toContain("a-test-password");
    expect(await passwordMatches("a-test-password", a)).toBe(true);
    expect(await passwordMatches("A-test-password", a)).toBe(false);
    expect(await passwordMatches("a-test-password", "plain")).toBe(false);
  });
});

describe("making the first account", () => {
  it("needs a code on a live site, and is closed without one", () => {
    expect(setupRule("mysql", undefined)).toBe("closed");
    expect(setupRule("mysql", "long-code")).toBe("code");
    expect(setupRule("sample", undefined)).toBe("open");
    expect(setupCodeMatches("long-code", "long-code")).toBe(true);
    expect(setupCodeMatches("wrong", "long-code")).toBe(false);
    expect(setupCodeMatches("", "")).toBe(false);
  });
  it("works once, signs in, and hides the key from scripts", async () => {
    expect((await send("setup", { ...owner, password: "short" })).status).toBe(400);
    expect((await send("setup", owner)).status).toBe(200);
    expect(options[0]).toMatchObject({ httpOnly: true, sameSite: "lax" });
    expect((await send("setup", { ...owner, email: "other@example.com" })).status).toBe(409);
  });
  it("refuses a wrong code", async () => {
    vi.stubEnv("ADMIN_SETUP_CODE", "long-code");
    expect((await send("setup", { ...owner, code: "guess" })).status).toBe(403);
    expect((await send("setup", { ...owner, code: "long-code" })).status).toBe(200);
  });
});

describe("signing in", () => {
  it("gives the same answer for a wrong password and an unknown email", async () => {
    await send("setup", owner);
    const wrong = await send("sign-in", { email: owner.email, password: "not-the-password" });
    const unknown = await send("sign-in", { email: "nobody@example.com", password: "not-the-password" });
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(await wrong.json()).toEqual(await unknown.json());
    expect((await send("sign-in", { email: "owner@EXAMPLE.com ", password: owner.password })).status).toBe(200);
  });
  it("stops guessing after ten tries", async () => {
    const tries = [];
    for (let i = 0; i < 11; i++) tries.push((await send("sign-in", { email: "a@example.com", password: "x" })).status);
    expect(tries.slice(0, 10).every((s) => s === 401)).toBe(true);
    expect(tries[10]).toBe(429);
  });
});

describe("what only an admin may do", () => {
  it.each(["stage", "answered", "catalog", "password", "sign-out"])("refuses %s without a session", async (action) => {
    expect((await send(action, { id: 1, stage: "sent" })).status).toBe(401);
  });
  it("refuses an old or invented key", async () => {
    jar.set("teecraft_admin", "invented");
    expect((await send("stage", { id: 1, stage: "sent" })).status).toBe(401);
  });
  it("refuses a form from another site, wrong values and unknown actions", async () => {
    await send("setup", owner);
    expect((await send("stage", { id: 1, stage: "sent" }, "text/plain")).status).toBe(415);
    expect((await send("stage", { id: 1, stage: "eaten" })).status).toBe(400);
    expect((await send("anything", {})).status).toBe(404);
    expect((await send("stage", { id: 1, stage: "sent" })).status).toBe(200);
  });
  it("changes the password only with the current one, and ends the session on sign-out", async () => {
    await send("setup", owner);
    expect((await send("password", { current: "wrong-password", next: "another-password" })).status).toBe(400);
    expect((await send("password", { current: owner.password, next: "another-password" })).status).toBe(200);
    const key = jar.get("teecraft_admin") as string;
    expect((await send("sign-out", {})).status).toBe(200);
    jar.set("teecraft_admin", key);
    expect((await send("sign-out", {})).status).toBe(401);
    expect((await send("sign-in", { email: owner.email, password: "another-password" })).status).toBe(200);
  });
});
