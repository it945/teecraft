import { db } from "@/db";
import { problem, TOO_MANY } from "@/server/http";
import { MAX_PICTURE_BYTES, pictureKind } from "@/server/images";
import { allowed } from "@/server/rate-limit";

const TOO_LARGE = "This picture is larger than 20 MB. Please save a smaller copy.";

/** Receives one picture at full size, just before the order that needs it. */
export async function POST(request: Request) {
  if (!allowed(request, "uploads", 60, 10)) return problem(429, TOO_MANY);
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[a-f0-9-]{36}$/.test(id)) return problem(400, "The picture has no valid name.");
  if (Number(request.headers.get("content-length")) > MAX_PICTURE_BYTES) return problem(413, TOO_LARGE);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.byteLength > MAX_PICTURE_BYTES) return problem(413, TOO_LARGE);
  const contentType = pictureKind(bytes);
  if (!contentType) return problem(415, "Please choose a PNG, JPG or WebP picture.");
  try {
    await db().saveUpload({ id, contentType, bytes });
    return Response.json({ id });
  } catch (error) {
    console.error("A picture could not be saved", error);
    return problem(500, "Your picture did not reach us. Please try again.");
  }
}

export const maxDuration = 60;
