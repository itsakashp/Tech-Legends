import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

/**
 * Upload receipts: /api/uploads signs each stored image for the uploading user, and the legend form
 * sends the signature back. New images without a valid receipt are rejected, so users can't attach
 * arbitrary URLs or someone else's Cloudinary assets.
 */
export function signUpload(userId: string, filename: string, url: string): string {
  return createHmac("sha256", env().SESSION_PASSWORD).update(`${userId}\n${filename}\n${url}`).digest("base64url");
}

export function verifyUpload(userId: string, filename: string, url: string, token: string | undefined): boolean {
  if (!token) return false;
  const expected = Buffer.from(signUpload(userId, filename, url));
  const actual = Buffer.from(token);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
