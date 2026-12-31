import type { NextRequest } from "next/server";
import { db } from "@/db";
import { problem } from "@/server/http";

/** Shows a picture only to someone who holds the secret address of an order that uses it. */
export async function GET(request: NextRequest, context: RouteContext<"/api/uploads/[id]">) {
  const { id } = await context.params;
  const token = request.nextUrl.searchParams.get("order") ?? "";
  if (!/^[a-f0-9-]{36}$/.test(id) || !/^[a-f0-9]{32}$/.test(token) || !(await db().orderHasUpload(token, id))) return problem(404, "This picture was not found.");
  const upload = await db().getUpload(id);
  if (!upload) return problem(404, "This picture was not found.");
  return new Response(new Uint8Array(upload.bytes), {
    headers: {
      ...(request.nextUrl.searchParams.has("download") ? { "Content-Disposition": `attachment; filename="picture-${id.slice(0, 8)}.${upload.contentType.split("/")[1]}"` } : {}),
      "Content-Type": upload.contentType, "Cache-Control": "private, max-age=3600", "Content-Security-Policy": "default-src 'none'",
    },
  });
}
