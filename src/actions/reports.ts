"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { AUTO_HIDE_REPORTS } from "@/lib/constants";
import { dbConnect, isObjectId } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import type { ActionResult } from "@/lib/types";
import { reportSchema } from "@/lib/validation";
import { Comment } from "@/models/Comment";
import { Legend } from "@/models/Legend";
import { Report } from "@/models/Report";

/** Flags a comment for moderators. Enough open reports hide it until an admin reviews it. */
export async function reportComment(commentId: string, reason: string, note = ""): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in to report comments." };
  const parsed = reportSchema.safeParse({ reason, note });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  if (!isObjectId(commentId)) return { ok: false, error: "Comment not found." };
  if (!(await rateLimit(`report:${user.id}`, 10, 60 * 60))) {
    return { ok: false, error: "You've sent a lot of reports. Please try again later." };
  }

  await dbConnect();
  const comment = await Comment.findById(commentId).select("author legend hidden");
  if (!comment) return { ok: false, error: "Comment not found." };
  if (String(comment.author) === user.id) return { ok: false, error: "You can't report your own comment." };

  try {
    await Report.create({ comment: comment._id, legend: comment.legend, reporter: user.id, ...parsed.data });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return { ok: false, error: "You've already reported this comment." };
    throw err;
  }

  const open = await Report.countDocuments({ comment: comment._id, status: "open" });
  if (open >= AUTO_HIDE_REPORTS && !comment.hidden) {
    comment.hidden = true;
    await comment.save();
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Thanks. Moderators will review it." };
}

/** Admin decision on a reported comment: keep it (dismiss reports) or delete it. */
export async function moderateComment(commentId: string, decision: "keep" | "delete"): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { ok: false, error: "Only admins can moderate comments." };
  if (!isObjectId(commentId)) return { ok: false, error: "Comment not found." };
  await dbConnect();

  const resolution = { resolvedBy: user.id, resolvedAt: new Date() };
  if (decision === "keep") {
    await Promise.all([
      Comment.updateOne({ _id: commentId }, { $set: { hidden: false } }),
      Report.updateMany({ comment: commentId, status: "open" }, { $set: { status: "dismissed", ...resolution } }),
    ]);
  } else {
    await Promise.all([
      Legend.updateMany({ comments: commentId }, { $pull: { comments: commentId } }),
      Comment.deleteOne({ _id: commentId }),
      Report.updateMany({ comment: commentId, status: "open" }, { $set: { status: "resolved", ...resolution } }),
    ]);
  }
  revalidatePath("/", "layout");
  return { ok: true, message: decision === "keep" ? "Reports dismissed; the comment stays." : "Comment deleted." };
}
