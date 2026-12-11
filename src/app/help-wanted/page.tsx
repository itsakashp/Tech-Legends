import { ArrowUpRight, HandHelping, Puzzle } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PortraitFallback } from "@/components/legends/legend-card";
import { Reveal } from "@/components/motion/primitives";
import { getCurrentUser } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { fixHref, GAPS, type GapId } from "@/lib/help-wanted";
import { getHelpWanted } from "@/lib/help-wanted-queries";
import { portrait } from "@/lib/images/url";

export const metadata: Metadata = {
  title: "Help wanted",
  description: "Legends missing a photo, quote, source or connections. Fill a gap, help the next reader and earn the Gap filler badge.",
  alternates: { canonical: "/help-wanted" },
};

type Props = { searchParams: Promise<{ gap?: string }> };

export default async function HelpWantedPage({ searchParams }: Props) {
  const [{ gap: gapParam }, viewer] = await Promise.all([searchParams, getCurrentUser()]);
  const { items, counts, total } = await getHelpWanted(viewer);
  const gap = GAPS.find((g) => g.id === gapParam)?.id ?? null;
  const shown = gap ? items.filter((i) => i.gaps.includes(gap)) : items;
  const label = (id: GapId) => GAPS.find((g) => g.id === id)!;
  const chip = (active: boolean) =>
    cn("inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition", active ? "border-lime/60 bg-lime/10 text-fg" : "border-line text-muted hover:text-fg");

  return (
    <section className="mx-auto max-w-5xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <Reveal>
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <HandHelping className="size-4" /> Help wanted
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
          Fill a <span className="text-gradient">gap</span>
        </h1>
        <p className="mt-4 max-w-2xl text-muted">
          {items.length} of {total} legends are missing something: a photo, a quote, a source or a connection. Suggest the
          missing fact and once it&apos;s approved it goes live. Fill three and you earn the{" "}
          <span className="inline-flex items-center gap-1 text-fg">
            <Puzzle className="size-4 text-lime" /> Gap filler
          </span>{" "}
          badge.
        </p>
      </Reveal>

      <nav aria-label="Filter by what's missing" className="mt-8 flex flex-wrap gap-2">
        <Link href="/help-wanted" className={chip(!gap)} aria-current={!gap ? "page" : undefined}>
          Everything <span className="font-mono text-xs text-muted">{items.length}</span>
        </Link>
        {GAPS.filter((g) => counts[g.id]).map((g) => (
          <Link key={g.id} href={`/help-wanted?gap=${g.id}`} className={chip(gap === g.id)} aria-current={gap === g.id ? "page" : undefined}>
            {g.label} <span className="font-mono text-xs text-muted">{counts[g.id]}</span>
          </Link>
        ))}
      </nav>

      {shown.length === 0 ? (
        <p className="glass mt-8 rounded-3xl p-8 text-center text-muted">Nothing missing here. Every legend is complete.</p>
      ) : (
        <ul className="mt-8 space-y-3">
          {shown.map(({ legend, gaps, canEdit }) => (
            <li key={legend.id} className="glass flex flex-col gap-4 rounded-[24px] p-4 sm:flex-row sm:items-center">
              <Link href={`/legends/${legend.slug}`} className="flex min-w-0 flex-1 items-center gap-4">
                <span className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-surface-2">
                  {legend.image ? (
                    <Image src={portrait(legend.image, "1:1")} alt="" fill sizes="56px" className="object-cover" />
                  ) : (
                    <PortraitFallback name={legend.name} className="[&_span]:text-lg" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-lg font-semibold leading-tight hover:text-lime">{legend.name}</span>
                  <span className="block truncate text-sm text-muted">{legend.knownFor || "Tech legend"}</span>
                </span>
              </Link>
              <div className="flex flex-wrap gap-1.5 sm:max-w-[55%] sm:justify-end">
                {gaps.map((g) => (
                  <Link
                    key={g}
                    href={fixHref(g, legend.slug, canEdit)}
                    title={label(g).need}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition hover:border-violet/60 hover:text-fg",
                      gap === g ? "border-lime/60 bg-lime/10 text-fg" : "border-line text-muted",
                    )}
                  >
                    {label(g).label} <ArrowUpRight className="size-3" />
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
