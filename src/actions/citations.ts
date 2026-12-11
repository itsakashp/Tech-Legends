"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { dbConnect, isObjectId } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import type { ActionResult } from "@/lib/types";
import { citationFlagSchema } from "@/lib/validation";
import { CitationFlag } from "@/models/CitationFlag";
import { Legend } from "@/models/Legend";

const sameClaim = (a: string, b: string) => a.replace(/\s+/g, " ").toLowerCase() === b.replace(/\s+/g, " ").toLowerCase();

/** Flags a sentence in a legend's biography as needing a source. */
export async function flagCitation(legendId: string, claim: string, note = ""): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in to flag a claim." };
  const parsed = citationFlagSchema.safeParse({ claim, note });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  if (!isObjectId(legendId)) return { ok: false, error: "Legend not found." };
  if (!(await rateLimit(`citation:${user.id}`, 10, 60 * 60))) return { ok: false, error: "You've flagged a lot recently. Please try again later." };

  await dbConnect();
  if (!(await Legend.exists({ _id: legendId }))) return { ok: false, error: "Legend not found." };
  const open = await CitationFlag.find({ legend: legendId, status: "open" }).select("claim").lean();
  if (open.some((f) => sameClaim(f.claim, parsed.data.claim))) return { ok: false, error: "That claim is already flagged." };
  await CitationFlag.create({ legend: legendId, reporter: user.id, ...parsed.data });
  revalidatePath("/", "layout");
  return { ok: true, message: "Flagged. It's listed on the page until someone adds a source." };
}

/** Admin: close a flag because a source was added ("resolved") or it isn't needed ("dismissed"). */
export async function closeCitationFlag(flagId: string, decision: "resolved" | "dismissed"): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { ok: false, error: "Only admins can close flags." };
  if (!isObjectId(flagId) || (decision !== "resolved" && decision !== "dismissed")) return { ok: false, error: "Flag not found." };
  await dbConnect();
  const res = await CitationFlag.updateOne(
    { _id: flagId, status: "open" },
    { $set: { status: decision, resolvedBy: user.id, resolvedAt: new Date() } },
  );
  if (res.matchedCount === 0) return { ok: false, error: "That flag is already closed." };
  revalidatePath("/", "layout");
  return { ok: true, message: decision === "resolved" ? "Marked as sourced." : "Flag dismissed." };
}
