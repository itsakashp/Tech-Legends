/** Wording, links and recipients for notifications, shared by the bell, the page and the server. */

export type NotificationKind = "reply" | "comment";

export type NotificationItem = {
  id: string;
  kind: NotificationKind;
  actor: string | null;
  legend: { name: string; slug: string } | null;
  commentId: string | null;
  snippet: string;
  read: boolean;
  createdAt: string;
};

export function notificationText(n: Pick<NotificationItem, "kind" | "actor" | "legend">) {
  const who = n.actor ? `@${n.actor}` : "Someone";
  const where = n.legend?.name ?? "a legend";
  return n.kind === "reply" ? `${who} replied in the discussion on ${where}` : `${who} commented on ${where}, which you added`;
}

export const notificationHref = (n: Pick<NotificationItem, "legend" | "commentId">) =>
  n.legend ? `/legends/${n.legend.slug}${n.commentId ? `#comment-${n.commentId}` : "#comments-heading"}` : "/notifications";

/** Drops entries for the person who acted and repeat recipients, keeping the first (most specific). */
export function recipients<T extends { user: unknown }>(actorId: string, entries: T[]): T[] {
  const seen = new Set<string>([actorId]);
  return entries.filter((e) => {
    const id = e.user ? String(e.user) : "";
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}
