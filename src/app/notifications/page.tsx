import { Bell } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { MarkAllRead } from "@/components/notifications/mark-all-read";
import { Avatar } from "@/components/ui/avatar";
import { requireUserOrRedirect } from "@/lib/auth/guards";
import { cn } from "@/lib/cn";
import { timeAgo } from "@/lib/format";
import { notificationHref, notificationText } from "@/lib/notification-format";
import { getNotifications } from "@/lib/notifications";

export const metadata: Metadata = { title: "Notifications", robots: { index: false } };

export default async function NotificationsPage() {
  const user = await requireUserOrRedirect("/notifications");
  const { unread, items } = await getNotifications(user.id, 100);
  return (
    <section className="mx-auto max-w-3xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
            <Bell className="size-4" /> Notifications
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.2rem,5vw,3.4rem)] font-bold leading-none">
            {unread ? `${unread} new` : "All caught up"}
          </h1>
        </div>
        {unread > 0 && <MarkAllRead />}
      </header>
      {items.length === 0 ? (
        <p className="glass rounded-[28px] p-6 text-muted">
          Nothing yet. When someone replies to you or comments on a legend you added, it shows up here.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((n) => (
            <li key={n.id}>
              <Link
                href={notificationHref(n)}
                className={cn("glass flex gap-3 rounded-3xl p-4 transition hover:border-violet/50", !n.read && "border-lime/40")}
              >
                <Avatar name={n.actor ?? "?"} size={36} />
                <div className="min-w-0 flex-1">
                  <p className={cn("leading-snug", !n.read && "font-medium")}>{notificationText(n)}</p>
                  {n.snippet && <p className="mt-1 text-sm text-muted">“{n.snippet}”</p>}
                  <p className="mt-1 text-xs text-muted">{timeAgo(n.createdAt)}</p>
                </div>
                {!n.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-lime" aria-label="Unread" />}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
