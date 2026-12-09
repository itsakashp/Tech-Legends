"use client";

import { FileUp, Flag, LogOut, PencilLine, Settings, UserRound } from "lucide-react";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import { useTransition } from "react";
import { logout } from "@/actions/auth";
import type { CurrentUser } from "@/lib/auth/session";
import { Avatar } from "@/components/ui/avatar";

const item =
  "flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-fg outline-none data-[highlighted]:bg-surface-2 [&_svg]:size-4 [&_svg]:text-muted";

export function UserMenu({ user }: { user: CurrentUser }) {
  const [signingOut, startSignOut] = useTransition();
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        className="rounded-full p-0.5 ring-1 ring-line transition hover:ring-violet/60 data-[state=open]:ring-violet"
        aria-label="Account menu"
      >
        <Avatar name={user.username} size={36} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={10}
          className="glass z-[60] min-w-52 rounded-2xl !bg-glass-strong p-1.5 shadow-2xl"
        >
          <div className="px-3 pb-2 pt-1.5">
            <p className="text-xs text-muted">Signed in as</p>
            <p className="truncate font-medium">@{user.username}</p>
            {user.role === "admin" && <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-lime">Admin</p>}
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item asChild className={item}>
            <Link href={`/u/${user.username}`}>
              <UserRound /> Your profile
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild className={item}>
            <Link href="/settings">
              <Settings /> Settings
            </Link>
          </DropdownMenu.Item>
          {user.role === "admin" && (
            <DropdownMenu.Item asChild className={item}>
              <Link href="/admin/import">
                <FileUp /> Import legends
              </Link>
            </DropdownMenu.Item>
          )}
          {user.role === "admin" && (
            <DropdownMenu.Item asChild className={item}>
              <Link href="/admin/reports">
                <Flag /> Reported comments
              </Link>
            </DropdownMenu.Item>
          )}
          {user.role === "admin" && (
            <DropdownMenu.Item asChild className={item}>
              <Link href="/admin/suggestions">
                <PencilLine /> Suggested edits
              </Link>
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item
            className={item}
            disabled={signingOut}
            onSelect={() => startSignOut(async () => logout())}
          >
            <LogOut /> {signingOut ? "Signing out…" : "Sign out"}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
