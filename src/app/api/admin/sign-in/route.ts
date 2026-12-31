import { z } from "zod";
import { checkSignIn, signIn } from "@/server/admin";
import { OUR_FAULT, problem, readJson, TOO_MANY } from "@/server/http";
import { allowed } from "@/server/rate-limit";

const schema = z.object({ email: z.string().max(254), password: z.string().max(200) });

export async function POST(request: Request) {
  if (!allowed(request, "sign-in", 10, 10)) return problem(429, TOO_MANY);
  const body = schema.safeParse(await readJson(request, 10_000));
  if (!body.success) return problem(400, "Please enter your email and password.");
  try {
    const admin = await checkSignIn(body.data.email, body.data.password);
    // One answer for both cases, so nobody can find out which emails exist.
    if (!admin) return problem(401, "This email and password do not match.");
    await signIn(admin, request);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Sign-in failed", error);
    return problem(500, OUR_FAULT);
  }
}
