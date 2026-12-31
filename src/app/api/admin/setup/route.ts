import { z } from "zod";
import { db } from "@/db";
import { MIN_PASSWORD } from "@/lib/orders";
import { hashPassword, setupCodeMatches, setupRule, signIn } from "@/server/admin";
import { OUR_FAULT, problem, readJson, TOO_MANY } from "@/server/http";
import { allowed } from "@/server/rate-limit";

const schema = z.object({ name: z.string().max(120), email: z.string().max(254), password: z.string().max(200), code: z.string().max(200) });

/** Makes the first admin account. Works once. */
export async function POST(request: Request) {
  if (!allowed(request, "setup", 10, 10)) return problem(429, TOO_MANY);
  const body = schema.safeParse(await readJson(request, 10_000));
  if (!body.success) return problem(400, "Please fill in every field.");
  const name = body.data.name.trim();
  const email = body.data.email.trim().toLowerCase();
  const fields: Record<string, string> = {};
  if (!name) fields.name = "Please add your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fields.email = "Please add your full email address.";
  if (body.data.password.length < MIN_PASSWORD) fields.password = `Please use at least ${MIN_PASSWORD} characters.`;
  if (Object.keys(fields).length) return problem(400, "Please look at the marked fields.", fields);
  try {
    const rule = setupRule(db().source);
    if (rule === "closed") return problem(403, "Setup is closed. Add ADMIN_SETUP_CODE in Hostinger first. See docs/hostinger.md.");
    if (rule === "code" && !setupCodeMatches(body.data.code)) return problem(403, "This setup code is not right.", { code: "Please check ADMIN_SETUP_CODE in Hostinger." });
    if (!(await db().createFirstAdmin({ name, email, passwordHash: await hashPassword(body.data.password) }))) return problem(409, "There already is an admin account. Please sign in.");
    const admin = await db().findAdmin(email);
    if (!admin) throw new Error("The new admin could not be read back");
    await signIn(admin, request);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Admin setup failed", error);
    return problem(500, OUR_FAULT);
  }
}
