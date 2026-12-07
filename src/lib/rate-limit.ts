import "server-only";
import { headers } from "next/headers";
import { dbConnect } from "@/lib/db";
import { RateLimit } from "@/models/RateLimit";

/** Best-effort client IP behind Render/Cloudflare. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("cf-connecting-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "local"
  );
}

/**
 * Fixed-window counter stored in MongoDB (survives restarts; expired windows are TTL-deleted).
 * Returns true when the call is allowed.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  await dbConnect();
  const now = new Date();
  const doc = await RateLimit.findOneAndUpdate(
    { key, expiresAt: { $gt: now } },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(now.getTime() + windowSeconds * 1000) } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  )
    .lean()
    .catch(async (err: { code?: number }) => {
      // An expired window still holds the unique key until the TTL monitor runs: reset it.
      if (err?.code !== 11000) throw err;
      return RateLimit.findOneAndUpdate(
        { key },
        { $set: { count: 1, expiresAt: new Date(now.getTime() + windowSeconds * 1000) } },
        { returnDocument: "after" },
      ).lean();
    });
  return (doc?.count ?? 0) <= limit;
}
