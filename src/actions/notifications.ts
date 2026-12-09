"use server";

import { getCurrentUser } from "@/lib/auth/session";
import { dbConnect, isObjectId } from "@/lib/db";
import type { NotificationItem } from "@/lib/notification-format";
import { getNotifications } from "@/lib/notifications";
import { Notification } from "@/models/Notification";

/** The bell's contents: unread count and the latest notifications. */
export async function fetchNotifications(): Promise<{ unread: number; items: NotificationItem[] } | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  return getNotifications(user.id, 12);
}

/** Marks some notifications, or all of them, as read. */
export async function markNotificationsRead(ids?: string[]): Promise<{ ok: true }> {
  const user = await getCurrentUser();
  if (!user) return { ok: true };
  await dbConnect();
  const filter = ids ? { _id: { $in: ids.filter(isObjectId) } } : {};
  await Notification.updateMany({ user: user.id, read: false, ...filter }, { $set: { read: true } });
  return { ok: true };
}
