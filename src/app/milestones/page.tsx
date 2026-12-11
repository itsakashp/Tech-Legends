import { Milestone as MilestoneIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { Reveal } from "@/components/motion/primitives";
import { MilestoneCard } from "@/components/timeline/timeline";
import { cn } from "@/lib/cn";
import { ERAS, eraForYear } from "@/lib/constants";
import { siteUrl } from "@/lib/env";
import { MILESTONE_KINDS, MILESTONES, withPeople, type MilestoneKind } from "@/lib/milestones";
import { getTimeline } from "@/lib/queries";
import { itemList } from "@/lib/structured-data";

export const metadata: Metadata = {
  title: "Milestones",
  description: "The machines, papers, languages, software and moments that shaped computing, from the Analytical Engine to AlphaFold.",
  alternates: { canonical: "/milestones" },
};

type Props = { searchParams: Promise<{ kind?: string }> };

export default async function MilestonesPage({ searchParams }: Props) {
  const { kind: kindParam } = await searchParams;
  const kind = kindParam && kindParam in MILESTONE_KINDS ? (kindParam as MilestoneKind) : null;
  const milestones = withPeople(
    MILESTONES.filter((m) => !kind || m.kind === kind),
    await getTimeline(),
  );
  const eras = ERAS.map((era) => ({ era, items: milestones.filter((m) => eraForYear(m.year)?.id === era.id) })).filter((e) => e.items.length);
  const chip = (active: boolean) =>
    cn("rounded-full border px-3.5 py-1.5 text-sm transition", active ? "border-lime/60 bg-lime/10 text-fg" : "border-line text-muted hover:text-fg");

  return (
    <section className="mx-auto max-w-7xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <JsonLd
        data={itemList(siteUrl(), {
          name: kind ? `${MILESTONE_KINDS[kind]} milestones` : "Milestones",
          path: kind ? `/milestones?kind=${kind}` : "/milestones",
          items: milestones.map((m) => ({ name: m.title, path: `/milestones/${m.slug}` })),
        })}
      />
      <Reveal>
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <MilestoneIcon className="size-4" /> {MILESTONES.length} milestones
        </p>
        <h1 className="mt-3 max-w-4xl font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
          Moments that <span className="text-gradient">changed everything</span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted">
          The machines, papers, languages, programs and companies that made computing what it is, and the legends behind
          them.
        </p>
      </Reveal>

      <nav aria-label="Filter by kind" className="mt-8 flex flex-wrap gap-2">
        <Link href="/milestones" className={chip(!kind)} aria-current={!kind ? "page" : undefined}>
          Everything
        </Link>
        {(Object.keys(MILESTONE_KINDS) as MilestoneKind[]).map((k) => (
          <Link key={k} href={`/milestones?kind=${k}`} className={chip(kind === k)} aria-current={kind === k ? "page" : undefined}>
            {MILESTONE_KINDS[k]}
          </Link>
        ))}
      </nav>

      {eras.map(({ era, items }) => (
        <section key={era.id} aria-labelledby={`era-${era.id}`} className="mt-14">
          <h2 id={`era-${era.id}`} className="mb-6 flex flex-wrap items-baseline gap-x-3 font-display text-2xl font-semibold sm:text-3xl">
            {era.label} <span className="font-mono text-sm font-normal text-muted">{era.range}</span>
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((m) => (
              <MilestoneCard key={m.slug} milestone={m} compact />
            ))}
          </div>
        </section>
      ))}
    </section>
  );
}
