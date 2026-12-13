"use client";

import { LayoutGrid, List, LoaderCircle, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { fetchLegendsPage } from "@/actions/browse";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { ERAS, FIELDS, SORTS, type SortId } from "@/lib/constants";
import { cn } from "@/lib/cn";
import type { LegendCardData } from "@/lib/types";
import { LegendCard, LegendRow } from "./legend-card";

export type ExploreParams = { q: string; field: string; era: string; sort: SortId; view: "grid" | "list" };

function useQueryUpdater() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const qs = next.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };
  return { update, pending };
}

export function ExploreControls({ params, total }: { params: ExploreParams; total: number }) {
  const { update, pending } = useQueryUpdater();
  const [q, setQ] = useState(params.q);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(() => update({ q: q.trim() || null }), 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const filtersActive = Boolean(params.q || params.field || params.era);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="glass relative flex h-13 flex-1 items-center gap-3 rounded-full px-5 transition focus-within:border-violet">
          <Search className="size-5 shrink-0 text-muted" />
          <span className="sr-only">Search legends</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search names, achievements and biographies…"
            className="h-full w-full bg-transparent text-[15px] text-fg outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
          />
          {pending ? (
            <LoaderCircle className="size-4 shrink-0 animate-spin text-muted" />
          ) : (
            q && (
              <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="text-muted hover:text-fg">
                <X className="size-4" />
              </button>
            )
          )}
        </label>
        <div className="flex gap-2">
          <label className="glass relative flex h-13 flex-1 items-center rounded-full px-5 sm:flex-none">
            <span className="sr-only">Sort by</span>
            <select
              value={params.sort}
              onChange={(e) => update({ sort: e.target.value === (params.q ? "relevance" : "timeline") ? null : e.target.value })}
              className="h-full w-full cursor-pointer appearance-none bg-transparent pr-6 text-sm text-fg outline-none [&>option]:bg-surface"
            >
              {SORTS.filter((s) => s.id !== "relevance" || params.q).map((s) => (
                <option key={s.id} value={s.id}>
                  Sort: {s.label}
                </option>
              ))}
            </select>
            <span aria-hidden className="pointer-events-none absolute right-5 text-xs text-muted">▾</span>
          </label>
          <div className="glass flex h-13 items-center rounded-full p-1" role="group" aria-label="Layout">
            {(["grid", "list"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => update({ view: v === "grid" ? null : v })}
                aria-pressed={params.view === v}
                aria-label={v === "grid" ? "Grid view" : "List view"}
                className={cn(
                  "relative grid size-11 place-items-center rounded-full transition-colors",
                  params.view === v ? "text-fg" : "text-muted hover:text-fg",
                )}
              >
                {params.view === v && (
                  <motion.span layoutId="view-pill" className="absolute inset-0 rounded-full bg-surface-2" />
                )}
                <span className="relative">{v === "grid" ? <LayoutGrid className="size-4" /> : <List className="size-4" />}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
        <Chip active={!params.era} onClick={() => update({ era: null })}>
          All eras
        </Chip>
        {ERAS.map((era) => (
          <Chip key={era.id} active={params.era === era.id} onClick={() => update({ era: params.era === era.id ? null : era.id })}>
            {era.label}
            <span className="font-mono text-[10px] opacity-60">{era.range}</span>
          </Chip>
        ))}
      </div>
      <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
        {FIELDS.map((field) => (
          <Chip key={field} active={params.field === field} onClick={() => update({ field: params.field === field ? null : field })}>
            {field}
          </Chip>
        ))}
      </div>

      <div className="flex items-center justify-between pt-2 text-sm text-muted">
        <p aria-live="polite">
          <span className="font-medium text-fg">{total}</span> {total === 1 ? "legend" : "legends"}
          {filtersActive && " match"}
        </p>
        {filtersActive && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              update({ q: null, field: null, era: null });
            }}
            className="text-fg underline-offset-4 hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}

export function ExploreResults({
  initial,
  hasMore: initialHasMore,
  params,
}: {
  initial: LegendCardData[];
  hasMore: boolean;
  params: ExploreParams;
}) {
  const [items, setItems] = useState(initial);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [page, setPage] = useState(1);
  const [loading, startLoading] = useTransition();

  function loadMore() {
    startLoading(async () => {
      const result = await fetchLegendsPage({ ...params, page: page + 1 });
      setItems((prev) => [...prev, ...result.items.filter((i) => !prev.some((p) => p.id === i.id))]);
      setHasMore(result.hasMore);
      setPage((p) => p + 1);
    });
  }

  if (items.length === 0) {
    return (
      <div className="glass mx-auto mt-6 max-w-xl rounded-[32px] px-6 py-16 text-center">
        <p className="font-display text-6xl">∅</p>
        <h2 className="mt-4 font-display text-2xl font-semibold">No legends found</h2>
        <p className="mt-2 text-muted">Try a different search or filter, or add the legend yourself.</p>
        <Button asChild className="mt-6">
          <Link href="/legends/new">Add a legend</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      {params.view === "list" ? (
        <div className="flex flex-col gap-3">
          <AnimatePresence initial={false}>
            {items.map((legend, i) => (
              <motion.div
                key={legend.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: (i % 12) * 0.03 }}
              >
                <LegendRow legend={legend} morph />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="grid gap-4 min-[520px]:grid-cols-2 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
          {items.map((legend, i) => (
            <motion.div
              key={legend.id}
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, delay: (i % 12) * 0.045, ease: [0.22, 1, 0.36, 1] }}
            >
              <LegendCard legend={legend} priority={i < 4} morph />
            </motion.div>
          ))}
        </div>
      )}
      {hasMore && (
        <div className="mt-10 flex justify-center">
          <Button variant="secondary" size="lg" onClick={loadMore} disabled={loading}>
            {loading && <LoaderCircle className="animate-spin" />} Load more legends
          </Button>
        </div>
      )}
    </>
  );
}
