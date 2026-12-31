import { z } from "zod";
import { db } from "@/db";
import { cutSchema, sizeSchema } from "@/lib/design/schema";
import { MIN_PASSWORD, STAGES } from "@/lib/orders";
import type { Stock } from "@/lib/shop";
import { checkSignIn, currentAdmin, hashPassword, signIn, signOut } from "@/server/admin";
import { OUR_FAULT, problem, readJson, TOO_MANY } from "@/server/http";
import { allowed } from "@/server/rate-limit";

const id = z.number().int().positive();
const cents = z.number().int().min(0).max(10_000_00);
const days = z.number().int().min(0).max(365);
const schemas = {
  stage: z.object({ id, stage: z.enum(STAGES) }),
  answered: z.object({ id, answered: z.boolean() }),
  password: z.object({ current: z.string().max(200), next: z.string().max(200) }),
  "sign-out": z.object({}),
  catalog: z.object({
    prices: z.array(z.object({ id: cutSchema, priceCents: cents.min(50) })).length(5),
    stock: z.record(cutSchema, z.record(sizeSchema, z.number().int().min(0).max(100_000))),
    settings: z
      .object({ currency: z.literal("USD"), deliveryCents: cents, deliveryMinDays: days, deliveryMaxDays: days, returnsDays: days, backPrintCents: cents })
      .refine((s) => s.deliveryMaxDays >= s.deliveryMinDays, "The longest delivery time must not be shorter than the shortest."),
    isSample: z.boolean(),
  }),
};

/** Everything an admin can change. Each request is checked for a signed-in admin first. */
export async function POST(request: Request, context: RouteContext<"/api/admin/[action]">) {
  const { action } = await context.params;
  // A form on another site cannot send this type, so it cannot act in the admin's name.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return problem(415, "Please send JSON.");
  try {
    const admin = await currentAdmin();
    if (!admin) return problem(401, "Please sign in again.");
    const body = await readJson(request, 50_000);
    const data = db();
    const wrong = (error?: z.ZodError) => problem(400, error?.issues.find((i) => i.code === "custom")?.message ?? "Please check what you entered.");

    if (action === "stage") {
      const v = schemas.stage.safeParse(body);
      if (!v.success) return wrong(v.error);
      await data.setStage(v.data.id, v.data.stage);
    } else if (action === "answered") {
      const v = schemas.answered.safeParse(body);
      if (!v.success) return wrong(v.error);
      await data.setAnswered(v.data.id, v.data.answered);
    } else if (action === "catalog") {
      const v = schemas.catalog.safeParse(body);
      if (!v.success) return wrong(v.error);
      await data.saveCatalog({ ...v.data, stock: v.data.stock as Stock });
    } else if (action === "password") {
      if (!allowed(request, "password", 10, 10)) return problem(429, TOO_MANY);
      const v = schemas.password.safeParse(body);
      if (!v.success) return wrong(v.error);
      if (v.data.next.length < MIN_PASSWORD) return problem(400, "Please look at the marked field.", { next: `Please use at least ${MIN_PASSWORD} characters.` });
      if (!(await checkSignIn(admin.email, v.data.current))) return problem(400, "Please look at the marked field.", { current: "This is not your current password." });
      await data.setPassword(admin.id, await hashPassword(v.data.next));
      await signIn(admin, request);
    } else if (action === "sign-out") await signOut();
    else return problem(404, "This action does not exist.");
    return Response.json({ ok: true });
  } catch (error) {
    console.error("An admin change failed", error);
    return problem(500, OUR_FAULT);
  }
}
