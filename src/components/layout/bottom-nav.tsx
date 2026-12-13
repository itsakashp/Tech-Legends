"use client";

import { Clock, Compass, House, Plus, UserRound } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

/** Floating app-style tab bar for phones. */
export function BottomNav({ username }: { username: string | null }) {
  const pathname = usePathname();
  const profileHref = username ? `/u/${username}` : `/login?next=${encodeURIComponent(pathname)}`;
  const tabs = [
    { href: "/", label: "Home", icon: House, active: pathname === "/" },
    { href: "/legends", label: "Explore", icon: Compass, active: pathname === "/legends" || /^\/legends\/(?!new)/.test(pathname) },
    { href: "/legends/new", label: "Add", icon: Plus, active: pathname === "/legends/new", primary: true },
    { href: "/timeline", label: "Timeline", icon: Clock, active: pathname.startsWith("/timeline") },
    {
      href: profileHref,
      label: username ? "Profile" : "Sign in",
      icon: UserRound,
      active: pathname.startsWith("/u/") || pathname === "/settings" || pathname === "/login" || pathname === "/register",
    },
  ];

  return (
    <nav
      aria-label="Primary"
      className="vt-bottom-nav pb-safe fixed inset-x-0 bottom-0 z-50 px-3 md:hidden"
    >
      <ul className="glass mx-auto mb-3 grid max-w-md grid-cols-5 items-center rounded-[26px] !bg-glass-strong p-1.5 shadow-[0_20px_50px_-12px_rgb(0_0_0/0.6)]">
        {tabs.map(({ href, label, icon: Icon, active, primary }) => (
          <li key={label} className="flex justify-center">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-14 w-full flex-col items-center justify-center gap-1 rounded-[20px] text-[11px] font-medium transition-colors",
                active ? "text-fg" : "text-muted",
              )}
            >
              {primary ? (
                <span className="grid size-11 place-items-center rounded-2xl bg-primary text-primary-fg shadow-[0_8px_24px_-6px_var(--glow)]">
                  <Icon className="size-5" />
                  <span className="sr-only">{label}</span>
                </span>
              ) : (
                <>
                  {active && (
                    <motion.span
                      layoutId="tab-pill"
                      className="absolute inset-0 -z-10 rounded-[20px] bg-surface-2"
                      transition={{ type: "spring", stiffness: 400, damping: 34 }}
                    />
                  )}
                  <Icon className={cn("size-5", active && "text-lime")} />
                  {label}
                </>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
