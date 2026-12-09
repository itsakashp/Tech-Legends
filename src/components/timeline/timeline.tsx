"use client";

import { Building2, Code, Cpu, FileText, MonitorCog, Sparkles, type LucideIcon } from "lucide-react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { PortraitFallback } from "@/components/legends/legend-card";
import { ERAS, eraForYear } from "@/lib/constants";
import { cn } from "@/lib/cn";
import { lifespanLabel, yearOf } from "@/lib/format";
import { portrait } from "@/lib/images/url";
import { MILESTONE_KINDS, type Milestone, type MilestoneKind } from "@/lib/milestones";
import type { TimelineEntry } from "@/lib/types";

/** A milestone with the legends it links to resolved (missing ones dropped). */
export type TimelineMilestone = Milestone & { people: { slug: string; name: string; image: string | null }[] };

type Item =
  | { type: "legend"; key: string; year: number | null; entry: TimelineEntry }
  | { type: "milestone"; key: string; year: number; milestone: TimelineMilestone };

type Show = "all" | "births" | "milestones";

const KIND_ICON: Record<MilestoneKind, LucideIcon> = {
  machine: Cpu,
  paper: FileText,
  language: Code,
  software: MonitorCog,
  company: Building2,
  moment: Sparkles,
};

/** Births and milestones in year order; in the same year, births come first. */
function mergeItems(entries: TimelineEntry[], milestones: TimelineMilestone[], show: Show): Item[] {
  const items: Item[] = [
    ...(show === "milestones" ? [] : entries.map((entry) => ({ type: "legend" as const, key: entry.id, year: yearOf(entry.born), entry }))),
    ...(show === "births"
      ? []
      : milestones.map((milestone, i) => ({ type: "milestone" as const, key: `m${i}`, year: milestone.year, milestone }))),
  ];
  return items
    .map((item, order) => ({ item, order }))
    .sort((a, b) => (a.item.year ?? 0) - (b.item.year ?? 0) || (a.item.type === b.item.type ? a.order - b.order : a.item.type === "legend" ? -1 : 1))
    .map(({ item }) => item);
}

function MilestoneCard({ milestone, compact }: { milestone: TimelineMilestone; compact?: boolean }) {
  const Icon = KIND_ICON[milestone.kind];
  return (
    <div className={cn("rounded-[24px] border border-dashed border-lime/40 bg-lime/[0.04] backdrop-blur", compact ? "p-4" : "w-[260px] p-5")}>
      <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-lime">
        <Icon className="size-3.5" /> {MILESTONE_KINDS[milestone.kind]}
        {compact && <span className="text-muted">· {milestone.year}</span>}
      </p>
      <h3 className="mt-2 font-display text-lg font-semibold leading-snug">{milestone.title}</h3>
      <p className="mt-1.5 line-clamp-3 text-sm text-muted">{milestone.detail}</p>
      {milestone.people.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {milestone.people.map((p) => (
            <Link
              key={p.slug}
              href={`/legends/${p.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/60 py-0.5 pl-0.5 pr-2.5 text-xs transition hover:border-violet/60"
            >
              <span className="relative size-5 overflow-hidden rounded-full bg-surface-2">
                {p.image && <Image src={portrait(p.image, "1:1")} alt="" fill sizes="20px" className="object-cover" />}
              </span>
              {p.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

const ERA_COLORS: Record<string, string> = {
  pioneers: "#f0abfc",
  foundations: "#a77be6",
  mainframe: "#6d8bff",
  "pc-internet": "#2cc6e0",
  modern: "#b8f97a",
};

function TimelineCard({ entry, compact }: { entry: TimelineEntry; compact?: boolean }) {
  return (
    <Link
      href={`/legends/${entry.slug}`}
      className={cn(
        "glass group flex overflow-hidden rounded-[24px] transition hover:border-violet/50 hover:shadow-[0_20px_50px_-20px_var(--glow)]",
        compact ? "items-center gap-4 p-3" : "w-[260px] flex-col",
      )}
    >
      <div className={cn("relative shrink-0 overflow-hidden", compact ? "size-20 rounded-2xl" : "aspect-[4/3] w-full")}>
        {entry.image ? (
          <Image
            src={portrait(entry.image, compact ? "1:1" : "4:3")}
            alt={entry.name}
            fill
            sizes={compact ? "80px" : "260px"}
            className="skeleton object-cover grayscale-[50%] transition duration-500 group-hover:scale-105 group-hover:grayscale-0"
          />
        ) : (
          <PortraitFallback name={entry.name} className="[&_span]:text-3xl" />
        )}
      </div>
      <div className={cn("min-w-0", compact ? "flex-1 pr-2" : "p-4")}>
        <p className="font-mono text-xs text-muted">{lifespanLabel(entry.born, entry.died)}</p>
        <h3 className="mt-1 truncate font-display text-lg font-semibold">{entry.name}</h3>
        {entry.knownFor && <p className="mt-1 line-clamp-2 text-sm text-muted">{entry.knownFor}</p>}
      </div>
    </Link>
  );
}

/** Desktop: the page scrolls vertically while the track glides sideways. */
function HorizontalTimeline({ items }: { items: Item[] }) {
  const section = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);

  useLayoutEffect(() => {
    const measure = () => {
      if (!track.current) return;
      setDistance(Math.max(0, track.current.scrollWidth - window.innerWidth + 80));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [items.length]);

  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  const x = useTransform(smooth, [0, 1], [0, -distance]);
  const progress = useTransform(smooth, [0, 1], ["0%", "100%"]);

  return (
    <div ref={section} className="relative hidden lg:block" style={{ height: `calc(100vh + ${distance}px)` }}>
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        <motion.div ref={track} style={{ x }} className="relative flex w-max items-center gap-8 px-[8vw] py-10">
          <div aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-line" />
          <motion.div aria-hidden style={{ width: progress }} className="bg-brand absolute left-0 top-1/2 h-[2px] origin-left" />
          {items.map((item, i) => {
            const year = item.year;
            const era = eraForYear(year);
            const above = i % 2 === 0;
            const startsEra = i === 0 || eraForYear(items[i - 1]!.year)?.id !== era?.id;
            const milestone = item.type === "milestone";
            return (
              <div key={item.key} className="relative flex h-[560px] w-[260px] shrink-0 flex-col justify-center">
                {startsEra && era && (
                  <span
                    className="absolute -left-4 top-0 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-widest"
                    style={{ color: ERA_COLORS[era.id], borderColor: `${ERA_COLORS[era.id]}55` }}
                  >
                    {era.label} · {era.range}
                  </span>
                )}
                <div className={cn("absolute inset-x-0", above ? "bottom-[calc(50%+34px)]" : "top-[calc(50%+34px)]")}>
                  {item.type === "legend" ? <TimelineCard entry={item.entry} /> : <MilestoneCard milestone={item.milestone} />}
                </div>
                {milestone ? (
                  <span className="absolute left-1/2 top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-bg bg-lime shadow-[0_0_16px_var(--lime)]" />
                ) : (
                  <span
                    className="absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg"
                    style={{ background: era ? ERA_COLORS[era.id] : "var(--muted)", boxShadow: `0 0 18px ${era ? ERA_COLORS[era.id] : "transparent"}` }}
                  />
                )}
                <span
                  className={cn(
                    "absolute left-1/2 -translate-x-1/2 font-display text-2xl font-bold tabular-nums text-muted",
                    above ? "top-[calc(50%+14px)]" : "bottom-[calc(50%+14px)]",
                  )}
                >
                  {year ?? "?"}
                </span>
              </div>
            );
          })}
        </motion.div>
        <p className="mx-auto mt-2 font-mono text-xs uppercase tracking-widest text-muted">Scroll to travel through time →</p>
      </div>
    </div>
  );
}

/** Phones and tablets: vertical spine that fills as you scroll. */
function VerticalTimeline({ items }: { items: Item[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 60%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <ol ref={ref} className="relative mx-auto max-w-2xl px-5 sm:px-8 lg:hidden">
      <div aria-hidden className="absolute bottom-0 left-[37px] top-0 w-px bg-line sm:left-[45px]" />
      <motion.div aria-hidden style={{ scaleY }} className="bg-brand absolute bottom-0 left-[36px] top-0 w-[3px] origin-top rounded-full sm:left-[44px]" />
      {items.map((item, i) => {
        const era = eraForYear(item.year);
        const startsEra = i === 0 || eraForYear(items[i - 1]!.year)?.id !== era?.id;
        const milestone = item.type === "milestone";
        return (
          <li key={item.key} className="relative pl-14">
            {startsEra && era && (
              <motion.p
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="mb-4 pt-6 font-mono text-xs uppercase tracking-widest"
                style={{ color: ERA_COLORS[era.id] }}
              >
                {era.label} · {era.range}
              </motion.p>
            )}
            <span
              aria-hidden
              className={cn(
                "absolute top-[calc(50%+var(--offset,0px))] -translate-y-1/2 border-2 border-bg",
                milestone ? "left-[10px] size-3.5 rotate-45 bg-lime" : "left-[9px] size-4 rounded-full",
              )}
              style={{
                ...(milestone
                  ? {}
                  : { background: era ? ERA_COLORS[era.id] : "var(--muted)", boxShadow: `0 0 14px ${era ? ERA_COLORS[era.id] : "transparent"}` }),
                ["--offset" as string]: startsEra ? "22px" : "0px",
              }}
            />
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="pb-4"
            >
              {item.type === "legend" ? <TimelineCard entry={item.entry} compact /> : <MilestoneCard milestone={item.milestone} compact />}
            </motion.div>
          </li>
        );
      })}
    </ol>
  );
}

const SHOW_OPTIONS: { id: Show; label: string }[] = [
  { id: "all", label: "Everything" },
  { id: "births", label: "Births" },
  { id: "milestones", label: "Milestones" },
];

export function Timeline({ entries, milestones }: { entries: TimelineEntry[]; milestones: TimelineMilestone[] }) {
  const [show, setShow] = useState<Show>("all");
  const items = mergeItems(entries, milestones, show);
  return (
    <>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="inline-flex rounded-full border border-line p-1" role="group" aria-label="Show on the timeline">
          {SHOW_OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={show === o.id}
              onClick={() => setShow(o.id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm transition",
                show === o.id ? "bg-surface-2 text-fg" : "text-muted hover:text-fg",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <HorizontalTimeline key={`h-${show}`} items={items} />
      <VerticalTimeline key={`v-${show}`} items={items} />
    </>
  );
}

export function EraLegend() {
  return (
    <div className="flex flex-wrap gap-2">
      {ERAS.map((era) => (
        <span key={era.id} className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-xs text-muted">
          <span className="size-2 rounded-full" style={{ background: ERA_COLORS[era.id] }} />
          {era.label}
        </span>
      ))}
    </div>
  );
}
