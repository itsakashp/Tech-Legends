"use server";

import { revalidatePath } from "next/cache";
import { canModify } from "@/lib/auth/guards";
import { getCurrentUser } from "@/lib/auth/session";
import { dbConnect, isObjectId } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import type { ActionResult, CommentData } from "@/lib/types";
import { commentSchema } from "@/lib/validation";
import { Comment } from "@/models/Comment";
import { Legend } from "@/models/Legend";
import { Report } from "@/models/Report";

export async function addComment(legendId: string, text: string): Promise<ActionResult<CommentData>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in to join the conversation." };
  const parsed = commentSchema.safeParse({ text });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  if (!isObjectId(legendId)) return { ok: false, error: "Legend not found." };
  if (!(await rateLimit(`comment:${user.id}`, 10, 60))) return { ok: false, error: "You're commenting very fast. Take a breath and try again." };

  await dbConnect();
  const legend = await Legend.findById(legendId).select("_id slug");
  if (!legend) return { ok: false, error: "Legend not found." };
  const comment = await Comment.create({ text: parsed.data.text, author: user.id, legend: legend._id });
  await Legend.updateOne({ _id: legend._id }, { $push: { comments: comment._id } });

  revalidatePath("/", "layout");
  return {
    ok: true,
    data: {
      id: String(comment._id),
      text: comment.text,
      createdAt: comment.createdAt.toISOString(),
      editedAt: null,
      author: { username: user.username },
      canModify: true,
      hidden: false,
      reported: false,
    },
  };
}

export async function editComment(commentId: string, text: string): Promise<ActionResult<{ text: string; editedAt: string }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in first." };
  const parsed = commentSchema.safeParse({ text });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  if (!isObjectId(commentId)) return { ok: false, error: "Comment not found." };

  await dbConnect();
  const comment = await Comment.findById(commentId);
  if (!comment) return { ok: false, error: "Comment not found." };
  if (!canModify(user, comment.author)) return { ok: false, error: "You can only edit your own comments." };
  comment.text = parsed.data.text;
  comment.editedAt = new Date();
  await comment.save();

  revalidatePath("/", "layout");
  return { ok: true, data: { text: comment.text, editedAt: comment.editedAt.toISOString() } };
}

export async function deleteComment(commentId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in first." };
  if (!isObjectId(commentId)) return { ok: false, error: "Comment not found." };

  await dbConnect();
  const comment = await Comment.findById(commentId);
  if (!comment) return { ok: true };
  if (!canModify(user, comment.author)) return { ok: false, error: "You can only delete your own comments." };
  await Legend.updateMany({ comments: comment._id }, { $pull: { comments: comment._id } });
  await comment.deleteOne();
  await Report.updateMany({ comment: comment._id, status: "open" }, { $set: { status: "resolved", resolvedAt: new Date() } });

  revalidatePath("/", "layout");
  return { ok: true };
}
