import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { ShareButton } from "@/components/legends/legend-actions";
import { LegendCard } from "@/components/legends/legend-card";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { MILESTONE_ICONS } from "@/components/timeline/milestone-icons";
import { MilestoneCard } from "@/components/timeline/timeline";
import { eraForYear } from "@/lib/constants";
import { siteUrl } from "@/lib/env";
import { getMilestone, MILESTONE_KINDS, milestoneContext, withPeople, type Milestone } from "@/lib/milestones";
import { getTimeline } from "@/lib/queries";
import { breadcrumbList } from "@/lib/structured-data";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const milestone = getMilestone((await params).slug);
  if (!milestone) return { title: "Milestone not found" };
  return {
    title: `${milestone.title} (${milestone.year})`,
    description: `${milestone.detail} ${milestone.why}`,
    alternates: { canonical: `/milestones/${milestone.slug}` },
  };
}

function StepLink({ milestone, direction }: { milestone: Milestone; direction: "prev" | "next" }) {
  return (
    <Link
      href={`/milestones/${milestone.slug}`}
      transitionTypes={[direction === "next" ? "nav-forward" : "nav-back"]}
      className={`glass group flex flex-1 items-center gap-3 rounded-[22px] p-4 transition hover:border-violet/50 ${direction === "next" ? "justify-end text-right" : ""}`}
    >
      {direction === "prev" && <ArrowLeft className="size-4 shrink-0 text-muted transition group-hover:text-fg" />}
      <span className="min-w-0">
        <span className="block font-mono text-xs text-lime">{milestone.year}</span>
        <span className="block truncate font-medium">{milestone.title}</span>
      </span>
      {direction === "next" && <ArrowRight className="size-4 shrink-0 text-muted transition group-hover:text-fg" />}
    </Link>
  );
}

export default async function MilestonePage({ params }: Props) {
  const context = milestoneContext((await params).slug);
  if (!context) notFound();
  const { milestone, prev, next } = context;
  const legends = await getTimeline();
  const bySlug = new Map(legends.map((l) => [l.slug, l]));
  const people = milestone.legends.flatMap((slug) => (bySlug.has(slug) ? [bySlug.get(slug)!] : []));
  const sameKind = withPeople(context.sameKind, legends);
  const Icon = MILESTONE_ICONS[milestone.kind];
  const era = eraForYear(milestone.year);

  return (
    <section className="mx-auto max-w-5xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <JsonLd
        data={breadcrumbList(siteUrl(), [
          { name: "Milestones", path: "/milestones" },
          { name: milestone.title, path: `/milestones/${milestone.slug}` },
        ])}
      />
      <Link href="/milestones" className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-fg">
        <ArrowLeft className="size-4" /> All milestones
      </Link>
      <Reveal className="mt-4">
        <p className="inline-flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <Icon className="size-4" /> {MILESTONE_KINDS[milestone.kind]} · {milestone.year}
          {era && <span className="text-muted">· {era.label}</span>}
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">{milestone.title}</h1>
        <p className="mt-5 max-w-3xl text-xl text-fg/90">{milestone.detail}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <ShareButton
            title={milestone.title}
            text={`${milestone.year}: ${milestone.title} on Tech Legends`}
            url={`${siteUrl()}/milestones/${milestone.slug}`}
          />
        </div>
      </Reveal>

      <Reveal>
        <section aria-labelledby="why-heading" className="glass mt-10 rounded-[28px] p-6 sm:p-8">
          <h2 id="why-heading" className="font-mono text-xs uppercase tracking-[0.25em] text-muted">
            Why it mattered
          </h2>
          <p className="mt-3 text-lg leading-relaxed">{milestone.why}</p>
        </section>
      </Reveal>

      {people.length > 0 && (
        <section aria-labelledby="who-heading">
          <h2 id="who-heading" className="mb-6 mt-14 font-display text-2xl font-semibold sm:text-3xl">
            {people.length === 1 ? "The legend behind it" : "The legends behind it"}
          </h2>
          <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {people.map((legend, i) => (
              <StaggerItem key={legend.id}>
                <LegendCard legend={legend} priority={i < 3} morph />
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}

      {sameKind.length > 0 && (
        <section aria-labelledby="more-heading">
          <h2 id="more-heading" className="mb-6 mt-14 font-display text-2xl font-semibold sm:text-3xl">
            More {MILESTONE_KINDS[milestone.kind].toLowerCase()} milestones
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sameKind.map((m) => (
              <MilestoneCard key={m.slug} milestone={m} compact />
            ))}
          </div>
        </section>
      )}

      <nav aria-label="Milestones before and after" className="mt-14 flex flex-col gap-3 sm:flex-row">
        {prev && <StepLink milestone={prev} direction="prev" />}
        {next && <StepLink milestone={next} direction="next" />}
      </nav>
      <p className="mt-8 text-center">
        <Link href="/timeline" className="inline-flex items-center gap-1.5 text-sm text-muted underline-offset-4 hover:text-fg hover:underline">
          <Clock className="size-4" /> See it on the timeline
        </Link>
      </p>
    </section>
  );
}
