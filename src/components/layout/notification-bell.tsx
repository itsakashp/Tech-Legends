"use client";

import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import { useCallback, useEffect, useState } from "react";
import { fetchNotifications, markNotificationsRead } from "@/actions/notifications";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";
import { timeAgo } from "@/lib/format";
import { notificationHref, notificationText, type NotificationItem } from "@/lib/notification-format";

/** Bell with an unread count; refreshes on navigation, on focus and every minute. */
export function NotificationBell() {
  const router = useRouter();
  const pathname = usePathname();
  const [data, setData] = useState<{ unread: number; items: NotificationItem[] } | null>(null);

  const refresh = useCallback(() => {
    fetchNotifications()
      .then((res) => res && setData(res))
      .catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh, pathname]);

  async function open(n: NotificationItem) {
    if (!n.read) {
      setData((d) => d && { unread: Math.max(0, d.unread - 1), items: d.items.map((x) => (x.id === n.id ? { ...x, read: true } : x)) });
      await markNotificationsRead([n.id]);
    }
    router.push(notificationHref(n));
  }

  async function readAll() {
    setData((d) => d && { unread: 0, items: d.items.map((x) => ({ ...x, read: true })) });
    await markNotificationsRead();
  }

  const unread = data?.unread ?? 0;
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        className="relative grid size-10 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-fg data-[state=open]:bg-surface-2 data-[state=open]:text-fg"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      >
        <Bell className="size-[18px]" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-lime px-1 font-mono text-[10px] font-bold leading-4 text-primary-fg">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={10}
          className="glass z-[60] w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl !bg-glass-strong p-1.5 shadow-2xl"
        >
          <div className="flex items-center justify-between px-3 pb-2 pt-1.5">
            <p className="text-sm font-medium">Notifications</p>
            {unread > 0 && (
              <button type="button" onClick={readAll} className="inline-flex items-center gap-1 text-xs text-muted transition hover:text-fg">
                <CheckCheck className="size-3.5" /> Mark all read
              </button>
            )}
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          {data && data.items.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted">Nothing yet. Replies and comments on your legends show up here.</p>}
          <div className="max-h-[60vh] overflow-y-auto">
            {data?.items.map((n) => (
              <DropdownMenu.Item
                key={n.id}
                onSelect={() => open(n)}
                className="flex cursor-pointer gap-3 rounded-xl px-3 py-2.5 outline-none data-[highlighted]:bg-surface-2"
              >
                <Avatar name={n.actor ?? "?"} size={32} />
                <div className="min-w-0 flex-1">
                  <p className={cn("text-sm leading-snug", !n.read && "font-medium")}>{notificationText(n)}</p>
                  {n.snippet && <p className="mt-0.5 truncate text-xs text-muted">“{n.snippet}”</p>}
                  <p className="mt-0.5 text-[11px] text-muted">{timeAgo(n.createdAt)}</p>
                </div>
                {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-lime" aria-label="Unread" />}
              </DropdownMenu.Item>
            ))}
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item asChild className="block rounded-xl px-3 py-2 text-center text-sm text-muted outline-none data-[highlighted]:bg-surface-2 data-[highlighted]:text-fg">
            <Link href="/notifications">See all</Link>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
