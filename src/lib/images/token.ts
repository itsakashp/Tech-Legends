import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

const sign = (...parts: string[]) => createHmac("sha256", env().SESSION_PASSWORD).update(parts.join("\n")).digest("base64url");

function matches(expected: string, token: string | undefined) {
  if (!token) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Upload receipts: /api/uploads signs each stored image for the uploading user, and the legend form
 * sends the signature back. New images without a valid receipt are rejected, so users can't attach
 * arbitrary URLs or someone else's Cloudinary assets.
 */
export function signUpload(userId: string, filename: string, url: string): string {
  return sign(userId, filename, url);
}

export function verifyUpload(userId: string, filename: string, url: string, token: string | undefined): boolean {
  return matches(signUpload(userId, filename, url), token);
}

/**
 * Credit receipts: photos imported from Wikimedia Commons come with a credit written by the server.
 * Anyone may keep that credit; only admins can write their own.
 */
export function signCredit(userId: string, filename: string, credit: string, creditUrl = ""): string {
  return sign("credit", userId, filename, credit, creditUrl);
}

export function verifyCredit(userId: string, filename: string, credit: string, creditUrl: string, token: string | undefined) {
  return matches(signCredit(userId, filename, credit, creditUrl), token);
}
