import { ArrowRight, ArrowUpRight, Quote, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { CountUp, Magnetic, Marquee, Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { LegendCard, PortraitFallback } from "@/components/legends/legend-card";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/chip";
import { ERAS, eraForYear } from "@/lib/constants";
import { lifespanLabel, yearOf } from "@/lib/format";
import { portrait } from "@/lib/images/url";
import type { LegendCardData, Stats } from "@/lib/types";
import { fieldSlug } from "@/lib/fields";
import { CircuitDivider } from "./circuit-divider";

export function SectionHeading({ eyebrow, title, action }: { eyebrow: string; title: ReactNode; action?: ReactNode }) {
  return (
    <Reveal className="mb-10 flex flex-col gap-4 sm:mb-14 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-lime">{eyebrow}</p>
        <h2 className="mt-3 max-w-2xl font-display text-[clamp(2rem,5vw,3.4rem)] font-bold leading-[1.02]">{title}</h2>
      </div>
      {action}
    </Reveal>
  );
}

export function StatsBand({ stats }: { stats: Stats }) {
  const span = stats.firstYear && stats.lastYear ? stats.lastYear - stats.firstYear : 0;
  const items = [
    { value: stats.legends, label: "Legends honoured" },
    { value: stats.comments, label: "Community comments" },
    { value: stats.contributors, label: "Contributors" },
    { value: span, label: `Years of history${stats.firstYear ? ` since ${stats.firstYear}` : ""}` },
  ];
  return (
    <section id="discover" className="mx-auto max-w-7xl scroll-mt-24 px-5 sm:px-8">
      <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {items.map((item) => (
          <StaggerItem key={item.label} className="glass rounded-3xl p-5 sm:p-7">
            <CountUp value={item.value} className="font-display text-4xl font-bold text-gradient sm:text-5xl" />
            <p className="mt-2 text-sm text-muted">{item.label}</p>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

export function LegendOfTheDay({ legend }: { legend: LegendCardData & { quote?: string } }) {
  const today = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" }).format(new Date());
  return (
    <section className="mx-auto max-w-7xl px-5 sm:px-8">
      <Reveal>
        <Link
          href={`/legends/${legend.slug}`}
          className="glass glow-border group grid overflow-hidden rounded-[36px] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
        >
          <div className="relative aspect-[4/5] overflow-hidden md:aspect-auto md:min-h-[520px]">
            {legend.image ? (
              <Image
                src={portrait(legend.image)}
                alt={legend.name}
                fill
                sizes="(min-width: 768px) 40vw, 100vw"
                className="skeleton object-cover transition duration-1000 group-hover:scale-105"
              />
            ) : (
              <PortraitFallback name={legend.name} />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent md:bg-gradient-to-r md:from-transparent md:to-black/20" />
          </div>
          <div className="flex flex-col justify-center gap-6 p-7 sm:p-10 lg:p-14">
            <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
              <Sparkles className="size-4" /> Legend of the day · {today}
            </p>
            <div>
              <h2 className="font-display text-[clamp(2.2rem,5vw,4rem)] font-bold leading-none">{legend.name}</h2>
              <p className="mt-3 font-mono text-sm text-muted">{lifespanLabel(legend.born, legend.died)} · {legend.POB}</p>
            </div>
            {legend.knownFor && <p className="text-xl text-fg/90 sm:text-2xl">{legend.knownFor}</p>}
            {legend.quote ? (
              <blockquote className="relative border-l-2 border-violet pl-5 text-lg italic text-muted">
                <Quote className="absolute -left-3 -top-3 size-5 rounded-full bg-bg p-1 text-violet" />
                {legend.quote}
              </blockquote>
            ) : (
              <p className="leading-relaxed text-muted">{legend.excerpt}</p>
            )}
            <span className="inline-flex items-center gap-2 font-medium text-fg">
              Read their story
              <ArrowRight className="size-4 transition group-hover:translate-x-1" />
            </span>
          </div>
        </Link>
      </Reveal>
    </section>
  );
}

export function FeaturedGrid({ legends }: { legends: LegendCardData[] }) {
  return (
    <section className="mx-auto max-w-7xl px-5 sm:px-8">
      <SectionHeading
        eyebrow="Hall of fame"
        title={
          <>
            Most <span className="text-gradient">loved</span> legends
          </>
        }
        action={
          <Button asChild variant="secondary">
            <Link href="/legends?sort=loved">
              See all <ArrowUpRight />
            </Link>
          </Button>
        }
      />
      <Stagger className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        {legends.map((legend, i) => (
          <StaggerItem key={legend.id}>
            <LegendCard legend={legend} priority={i < 2} morph />
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

export function NameMarquee({ legends }: { legends: LegendCardData[] }) {
  const half = Math.ceil(legends.length / 2);
  const rows = [legends.slice(0, half), legends.slice(half)];
  return (
    <section aria-label="All legends" className="space-y-4 py-6">
      {rows.map((row, r) => (
        <Marquee key={r} duration={50 + r * 10} reverse={r === 1}>
          {row.map((l) => (
            <Link
              key={l.id}
              href={`/legends/${l.slug}`}
              className="group flex items-center gap-3 rounded-full border border-line bg-glass px-3 py-2 pr-5 transition hover:border-violet/50"
            >
              <span className="relative size-10 overflow-hidden rounded-full bg-surface-2">
                {l.image && <Image src={portrait(l.image, "1:1")} alt="" fill sizes="40px" className="object-cover grayscale transition group-hover:grayscale-0" />}
              </span>
              <span className="whitespace-nowrap font-display text-lg font-medium sm:text-2xl">{l.name}</span>
              <span className="font-mono text-xs text-muted">{yearOf(l.born)}</span>
            </Link>
          ))}
        </Marquee>
      ))}
    </section>
  );
}

export function TimelineTeaser({ legends }: { legends: LegendCardData[] }) {
  const counts = ERAS.map((era) => ({
    era,
    items: legends.filter((l) => eraForYear(yearOf(l.born))?.id === era.id),
  }));
  return (
    <section className="mx-auto max-w-7xl px-5 sm:px-8">
      <SectionHeading
        eyebrow="Two centuries of ideas"
        title={
          <>
            From the Analytical Engine <span className="text-gradient">to the cloud</span>
          </>
        }
        action={
          <Button asChild>
            <Link href="/timeline">
              Open the timeline <ArrowRight />
            </Link>
          </Button>
        }
      />
      <CircuitDivider className="mb-8" />
      <Stagger className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {counts.map(({ era, items }) => (
          <StaggerItem key={era.id}>
            <Link
              href={`/legends?era=${era.id}&sort=timeline`}
              className="glass group flex h-full flex-col rounded-3xl p-5 transition hover:border-violet/40"
            >
              <span className="font-mono text-xs text-muted">{era.range}</span>
              <span className="mt-2 font-display text-xl font-semibold">{era.label}</span>
              <div className="mt-5 flex -space-x-3">
                {items.slice(0, 5).map((l) => (
                  <span key={l.id} className="relative size-10 overflow-hidden rounded-full border-2 border-surface bg-surface-2">
                    {l.image && <Image src={portrait(l.image, "1:1")} alt="" fill sizes="40px" className="object-cover" />}
                  </span>
                ))}
              </div>
              <span className="mt-auto pt-5 text-sm text-muted transition group-hover:text-fg">
                {items.length} {items.length === 1 ? "legend" : "legends"} <ArrowRight className="inline size-3.5" />
              </span>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

export function FieldsCloud({ fields }: { fields: { name: string; count: number }[] }) {
  return (
    <section className="mx-auto max-w-5xl px-5 text-center sm:px-8">
      <Reveal>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-lime">Browse by field</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          {fields.map((f) => (
            <Link key={f.name} href={`/fields/${fieldSlug(f.name)}`}>
              <Tag className="h-10 px-4 text-xs transition hover:border-violet/60 hover:text-fg">
                {f.name}
                <span className="ml-2 text-lime">{f.count}</span>
              </Tag>
            </Link>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

export function ContributeCta() {
  return (
    <section className="mx-auto max-w-7xl px-5 sm:px-8">
      <Reveal>
        <div className="glass glow-border relative overflow-hidden rounded-[36px] px-6 py-14 text-center sm:px-12 sm:py-20">
          <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,var(--glow),transparent_65%)]" />
          <h2 className="mx-auto max-w-3xl font-display text-[clamp(2rem,5vw,3.6rem)] font-bold leading-[1.02]">
            Know a legend we&apos;re <span className="text-gradient">missing?</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-muted">
            Grace Hopper? Dennis Ritchie? Margaret Hamilton? Add their story, upload a portrait, and let the community
            celebrate them.
          </p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Magnetic>
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/legends/new">Add a legend</Link>
              </Button>
            </Magnetic>
            <Magnetic>
              <Button asChild size="lg" variant="secondary" className="w-full sm:w-auto">
                <Link href="/register">Create an account</Link>
              </Button>
            </Magnetic>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
