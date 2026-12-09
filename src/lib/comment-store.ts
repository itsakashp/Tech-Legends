import "server-only";
import type { Types } from "mongoose";
import { Comment } from "@/models/Comment";
import { Legend } from "@/models/Legend";
import { Notification } from "@/models/Notification";
import { Report } from "@/models/Report";

/**
 * Deletes comments together with their replies, unlinks them from legends, closes their open
 * reports and drops notifications about them.
 */
export async function removeComments(ids: (Types.ObjectId | string)[], resolution: Record<string, unknown> = {}) {
  const replies = await Comment.find({ parent: { $in: ids } }).select("_id").lean<{ _id: Types.ObjectId }[]>();
  const all = [...ids.map(String), ...replies.map((r) => String(r._id))];
  await Promise.all([
    Legend.updateMany({ comments: { $in: all } }, { $pull: { comments: { $in: all } } }),
    Comment.deleteMany({ _id: { $in: all } }),
    Report.updateMany({ comment: { $in: all }, status: "open" }, { $set: { status: "resolved", resolvedAt: new Date(), ...resolution } }),
    Notification.deleteMany({ comment: { $in: all } }),
  ]);
  return all.length;
}
