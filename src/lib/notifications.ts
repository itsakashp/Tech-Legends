import "server-only";
import { Types } from "mongoose";
import { dbConnect } from "@/lib/db";
import { excerpt } from "@/lib/format";
import { recipients, type NotificationItem, type NotificationKind } from "@/lib/notification-format";
import { Notification } from "@/models/Notification";

export type { NotificationItem, NotificationKind } from "@/lib/notification-format";

/** Creates notifications, skipping anyone notifying themselves and duplicate recipients. */
export async function notify(
  actorId: string,
  entries: { user: unknown; kind: NotificationKind; legend: unknown; comment: unknown }[],
) {
  const docs = recipients(actorId, entries);
  if (docs.length) await Notification.insertMany(docs.map((d) => ({ ...d, actor: actorId })));
}

type Row = {
  _id: Types.ObjectId;
  kind: NotificationKind;
  read: boolean;
  createdAt: Date;
  actor?: { username: string } | null;
  legend?: { _id: Types.ObjectId; name: string; slug?: string } | null;
  comment?: { _id: Types.ObjectId; text: string } | null;
};

export async function getNotifications(userId: string, limit = 20): Promise<{ unread: number; items: NotificationItem[] }> {
  await dbConnect();
  const [unread, rows] = await Promise.all([
    Notification.countDocuments({ user: userId, read: false }),
    Notification.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("actor", "username")
      .populate("legend", "name slug")
      .populate("comment", "text")
      .lean<Row[]>(),
  ]);
  return {
    unread,
    items: rows.map((r) => ({
      id: String(r._id),
      kind: r.kind,
      actor: r.actor?.username ?? null,
      legend: r.legend ? { name: r.legend.name, slug: r.legend.slug || String(r.legend._id) } : null,
      commentId: r.comment ? String(r.comment._id) : null,
      snippet: r.comment ? excerpt(r.comment.text, 90) : "",
      read: r.read,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}
