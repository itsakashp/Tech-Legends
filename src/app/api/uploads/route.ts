import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { deleteStoredImages, storeImage, UploadError } from "@/lib/images/storage";
import { signUpload, verifyUpload } from "@/lib/images/token";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Rejects cross-site requests (the session cookie is SameSite=Lax, this is defence in depth). */
function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to upload images." }, { status: 401 });
  if (!(await rateLimit(`upload:${user.id}`, 40, 60 * 60))) {
    return NextResponse.json({ error: "Upload limit reached. Try again later." }, { status: 429 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No image received." }, { status: 400 });

  try {
    const stored = await storeImage(file);
    return NextResponse.json({ ...stored, token: signUpload(user.id, stored.filename, stored.url) });
  } catch (err) {
    if (err instanceof UploadError) return NextResponse.json({ error: err.message }, { status: 400 });
    console.error("Image upload failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 502 });
  }
}

/** Discards an image the user uploaded but removed from the form before saving. */
export async function DELETE(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { url?: string; filename?: string; token?: string } | null;
  if (!body?.url || !body.filename || !verifyUpload(user.id, body.filename, body.url, body.token)) {
    return NextResponse.json({ error: "Unknown upload." }, { status: 400 });
  }
  await deleteStoredImages([body.filename]);
  return NextResponse.json({ ok: true });
}
