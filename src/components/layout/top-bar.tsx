"use client";

import { Search } from "lucide-react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { CurrentUser } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Wordmark } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { NotificationBell } from "./notification-bell";
import { UserMenu } from "./user-menu";
import { openCommandPalette } from "./command-palette";

const LINKS = [
  { href: "/legends", label: "Explore" },
  { href: "/timeline", label: "Timeline" },
  { href: "/connections", label: "Connections" },
  { href: "/legends/new", label: "Add a legend" },
];

export function TopBar({ user }: { user: CurrentUser | null }) {
  const pathname = usePathname();
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 12);
    setHidden(y > 140 && y > prev + 4 ? true : y < prev - 4 ? false : hidden);
  });

  return (
    <motion.header
      animate={{ y: hidden ? "-110%" : 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="vt-header fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5"
    >
      <div
        className={cn(
          "mx-auto flex h-14 max-w-7xl items-center gap-2 rounded-full px-3 transition-[background-color,border-color,box-shadow] duration-300 sm:px-4",
          scrolled ? "glass !bg-glass-strong shadow-[0_10px_40px_-15px_rgb(0_0_0/0.5)]" : "border border-transparent",
        )}
      >
        <Link href="/" className="mr-auto rounded-full py-1 pr-2" aria-label="Tech Legends home">
          <Wordmark />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => {
            const active = l.href === "/legends" ? pathname === "/legends" || /^\/legends\/(?!new)/.test(pathname) : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "relative rounded-full px-4 py-2 text-sm transition-colors",
                  active ? "text-fg" : "text-muted hover:text-fg",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-surface-2"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                {l.label}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={openCommandPalette}
          className="group flex h-10 items-center gap-2 rounded-full border border-line bg-glass px-3 text-sm text-muted transition hover:border-violet/50 hover:text-fg sm:pr-2 md:ml-2"
          aria-label="Search legends"
        >
          <Search className="size-4" />
          <span className="hidden lg:inline">Search</span>
          <kbd className="hidden rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted lg:inline">
            ⌘K
          </kbd>
        </button>
        <ThemeToggle />
        {user ? (
          <>
            <NotificationBell />
            <UserMenu user={user} />
          </>
        ) : (
          <div className="flex items-center gap-1">
            <Link
              href={`/login?next=${encodeURIComponent(pathname)}`}
              className="hidden rounded-full px-3 py-2 text-sm text-muted transition hover:text-fg sm:inline"
            >
              Sign in
            </Link>
            <Button asChild size="sm">
              <Link href="/register">Join</Link>
            </Button>
          </div>
        )}
      </div>
    </motion.header>
  );
}
