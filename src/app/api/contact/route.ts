import { z } from "zod";
import { db } from "@/db";
import { cutSchema, itemsSchema, shirtColorSchema, sizeSchema } from "@/lib/design/schema";
import { checkNote } from "@/lib/forms";
import { OUR_FAULT, problem, readJson, TOO_MANY } from "@/server/http";
import { allowed } from "@/server/rate-limit";

const schema = z.object({
  topic: z.string(),
  who: z.string(),
  mail: z.string(),
  text: z.string(),
  shirt: z.object({ cut: cutSchema, color: shirtColorSchema, size: sizeSchema, items: itemsSchema }).nullable(),
});

export async function POST(request: Request) {
  if (!allowed(request, "contact", 8, 10)) return problem(429, TOO_MANY);
  const body = schema.safeParse(await readJson(request, 2_000_000));
  if (!body.success) return problem(400, "Your message could not be read. Please try again.");
  const { shirt, ...form } = body.data;
  const fields = checkNote(form);
  if (Object.keys(fields).length) return problem(400, "Please look at the marked fields.", fields);
  try {
    await db().saveMessage({ topic: form.topic, name: form.who.trim(), email: form.mail.trim(), text: form.text.trim(), shirt });
    return Response.json({ ok: true });
  } catch (error) {
    console.error("A message could not be saved", error);
    return problem(500, OUR_FAULT);
  }
}
