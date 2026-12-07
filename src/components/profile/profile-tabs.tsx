"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { LegendCard } from "@/components/legends/legend-card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { LegendCardData } from "@/lib/types";

export function ProfileTabs({
  legends,
  favorites,
  isSelf,
}: {
  legends: LegendCardData[];
  favorites: LegendCardData[];
  isSelf: boolean;
}) {
  const tabs = [
    { id: "legends", label: "Contributions", items: legends },
    { id: "favorites", label: "Favourites", items: favorites },
  ] as const;
  const [active, setActive] = useState<(typeof tabs)[number]["id"]>(legends.length || !favorites.length ? "legends" : "favorites");
  const current = tabs.find((t) => t.id === active)!;

  return (
    <div>
      <div role="tablist" aria-label="Profile sections" className="glass inline-flex rounded-full p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={active === t.id}
            onClick={() => setActive(t.id)}
            className={cn(
              "relative rounded-full px-5 py-2.5 text-sm transition-colors",
              active === t.id ? "text-fg" : "text-muted hover:text-fg",
            )}
          >
            {active === t.id && <motion.span layoutId="profile-tab" className="absolute inset-0 rounded-full bg-surface-2" />}
            <span className="relative">
              {t.label} <span className="ml-1 font-mono text-xs text-muted">{t.items.length}</span>
            </span>
          </button>
        ))}
      </div>

      <div role="tabpanel" className="mt-8">
        {current.items.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-line px-6 py-14 text-center text-muted">
            {current.id === "legends"
              ? isSelf
                ? "You haven't added a legend yet."
                : "No contributions yet."
              : isSelf
                ? "Tap the heart on any legend to save it here."
                : "No favourites yet."}
            {isSelf && current.id === "legends" && (
              <div className="mt-5">
                <Button asChild size="sm">
                  <Link href="/legends/new">Add your first legend</Link>
                </Button>
              </div>
            )}
          </div>
        ) : (
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid gap-4 min-[520px]:grid-cols-2 sm:gap-5 md:grid-cols-3 xl:grid-cols-4"
          >
            {current.items.map((l) => (
              <LegendCard key={l.id} legend={l} />
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}
