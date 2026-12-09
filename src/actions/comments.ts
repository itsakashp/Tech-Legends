"use server";

import type { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { canModify } from "@/lib/auth/guards";
import { getCurrentUser } from "@/lib/auth/session";
import { dbConnect, isObjectId } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import type { ActionResult, CommentData } from "@/lib/types";
import { removeComments } from "@/lib/comment-store";
import { notify } from "@/lib/notifications";
import { commentSchema } from "@/lib/validation";
import { Comment } from "@/models/Comment";
import { Legend } from "@/models/Legend";

/** Posts a comment, or a reply when `parentId` is given. Replies to a reply join the same thread. */
export async function addComment(legendId: string, text: string, parentId?: string): Promise<ActionResult<CommentData>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in to join the conversation." };
  const parsed = commentSchema.safeParse({ text });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  if (!isObjectId(legendId)) return { ok: false, error: "Legend not found." };
  if (!(await rateLimit(`comment:${user.id}`, 10, 60))) return { ok: false, error: "You're commenting very fast. Take a breath and try again." };

  if (parentId !== undefined && !isObjectId(parentId)) return { ok: false, error: "That comment no longer exists." };

  await dbConnect();
  const legend = await Legend.findById(legendId).select("_id slug author");
  if (!legend) return { ok: false, error: "Legend not found." };
  type ParentRow = { _id: Types.ObjectId; author?: Types.ObjectId; parent?: Types.ObjectId };
  let parent: ParentRow | null = null;
  if (parentId) {
    parent = await Comment.findOne({ _id: parentId, legend: legend._id }).select("author parent").lean<ParentRow>();
    if (!parent) return { ok: false, error: "That comment no longer exists." };
    if (parent.parent) parent = await Comment.findById(parent.parent).select("author parent").lean<ParentRow>();
    if (!parent) return { ok: false, error: "That conversation no longer exists." };
  }
  const comment = await Comment.create({
    text: parsed.data.text,
    author: user.id,
    legend: legend._id,
    ...(parent ? { parent: parent._id } : {}),
  });
  await Legend.updateOne({ _id: legend._id }, { $push: { comments: comment._id } });
  // The person replied to and the thread's author hear about replies; the legend's author hears
  // about any new comment. notify() skips the commenter and duplicates.
  const repliedTo =
    parentId && parentId !== String(parent?._id) ? await Comment.findById(parentId).select("author").lean<{ author?: Types.ObjectId }>() : null;
  const about = { legend: legend._id, comment: comment._id };
  await notify(user.id, [
    ...(repliedTo ? [{ user: repliedTo.author, kind: "reply" as const, ...about }] : []),
    ...(parent ? [{ user: parent.author, kind: "reply" as const, ...about }] : []),
    { user: legend.author, kind: "comment" as const, ...about },
  ]);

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
      parentId: parent ? String(parent._id) : null,
      upvotes: 0,
      upvoted: false,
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
  // Deleting a comment removes its replies as well.
  await removeComments([comment._id]);

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Adds or removes the viewer's upvote. People can't upvote their own comments. */
export async function toggleUpvote(commentId: string): Promise<ActionResult<{ upvotes: number; upvoted: boolean }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in to upvote." };
  if (!isObjectId(commentId)) return { ok: false, error: "Comment not found." };
  if (!(await rateLimit(`upvote:${user.id}`, 60, 10 * 60))) return { ok: false, error: "Slow down a little." };

  await dbConnect();
  const comment = await Comment.findById(commentId).select("author upvoters");
  if (!comment) return { ok: false, error: "Comment not found." };
  if (String(comment.author) === user.id) return { ok: false, error: "You can't upvote your own comment." };
  const has = comment.upvoters.some((id) => String(id) === user.id);
  const updated = await Comment.findOneAndUpdate(
    { _id: comment._id, upvoters: has ? user.id : { $ne: user.id } },
    has ? { $pull: { upvoters: user.id }, $inc: { upvotes: -1 } } : { $addToSet: { upvoters: user.id }, $inc: { upvotes: 1 } },
    { returnDocument: "after" },
  ).select("upvotes upvoters");
  const final = updated ?? comment;
  return {
    ok: true,
    data: { upvotes: Math.max(0, final.get("upvotes") ?? 0), upvoted: final.upvoters.some((id) => String(id) === user.id) },
  };
}
