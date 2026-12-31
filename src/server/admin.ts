import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, type Admin } from "@/db";

const COOKIE = "teecraft_admin";
const DAYS = 14;

// ---- passwords: only a slow, salted hash is ever stored

const COST: ScryptOptions = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => scrypt(password.normalize("NFKC"), salt, 32, COST, (error, key) => (error ? reject(error) : resolve(key))));

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${(await derive(password, salt)).toString("base64")}`;
}

export async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const [kind, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const given = await derive(password, Buffer.from(salt, "base64"));
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Does the same work for an unknown email, so the time taken does not tell which emails exist. */
const NOBODY = `scrypt$${Buffer.alloc(16).toString("base64")}$${Buffer.alloc(32).toString("base64")}`;
export async function checkSignIn(email: string, password: string): Promise<Admin | null> {
  const admin = await db().findAdmin(email.trim().toLowerCase());
  const right = await passwordMatches(password, admin?.passwordHash ?? NOBODY);
  return admin && right ? { id: admin.id, email: admin.email, name: admin.name } : null;
}

// ---- sessions: the browser holds a random key, the database only its fingerprint

const fingerprint = (token: string) => createHash("sha256").update(token).digest("hex");

export async function signIn(admin: Admin, request: Request): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + DAYS * 86_400_000);
  await db().startSession(admin.id, fingerprint(token), expires);
  const https = (process.env.SITE_URL ?? request.url).startsWith("https:");
  // Out of reach for scripts, and not sent when another site posts something in the admin's name.
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: https, path: "/", expires });
}

export async function signOut(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db().endSession(fingerprint(token));
  jar.delete(COOKIE);
}

export async function currentAdmin(): Promise<Admin | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? db().findSession(fingerprint(token)) : null;
}

/** Every admin page starts with this. A layout alone does not protect the pages in it. */
export async function adminOnly(): Promise<Admin> {
  return (await currentAdmin()) ?? redirect((await db().hasAdmin()) ? "/admin/login" : "/admin/setup");
}

/**
 * Making the first account needs ADMIN_SETUP_CODE, so a stranger who finds the page first cannot take the shop.
 * On sample data there is nothing to take, and no code is needed.
 */
export type SetupRule = "open" | "code" | "closed";
export const setupRule = (source: "mysql" | "sample", code = process.env.ADMIN_SETUP_CODE): SetupRule =>
  code ? "code" : source === "sample" ? "open" : "closed";
export function setupCodeMatches(given: string, code = process.env.ADMIN_SETUP_CODE ?? ""): boolean {
  return !!code && timingSafeEqual(createHash("sha256").update(given).digest(), createHash("sha256").update(code).digest());
}
