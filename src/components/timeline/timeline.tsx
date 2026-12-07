"use client";

import { motion, useScroll, useSpring, useTransform } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { PortraitFallback } from "@/components/legends/legend-card";
import { ERAS, eraForYear } from "@/lib/constants";
import { cn } from "@/lib/cn";
import { lifespanLabel, yearOf } from "@/lib/format";
import { portrait } from "@/lib/images/url";
import type { TimelineEntry } from "@/lib/types";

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
function HorizontalTimeline({ entries }: { entries: TimelineEntry[] }) {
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
  }, [entries.length]);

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
          {entries.map((entry, i) => {
            const year = yearOf(entry.born);
            const era = eraForYear(year);
            const above = i % 2 === 0;
            const startsEra = i === 0 || eraForYear(yearOf(entries[i - 1]!.born))?.id !== era?.id;
            return (
              <div key={entry.id} className="relative flex h-[560px] w-[260px] shrink-0 flex-col justify-center">
                {startsEra && era && (
                  <span
                    className="absolute -left-4 top-0 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-widest"
                    style={{ color: ERA_COLORS[era.id], borderColor: `${ERA_COLORS[era.id]}55` }}
                  >
                    {era.label} · {era.range}
                  </span>
                )}
                <div className={cn("absolute inset-x-0", above ? "bottom-[calc(50%+34px)]" : "top-[calc(50%+34px)]")}>
                  <TimelineCard entry={entry} />
                </div>
                <span
                  className="absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg"
                  style={{ background: era ? ERA_COLORS[era.id] : "var(--muted)", boxShadow: `0 0 18px ${era ? ERA_COLORS[era.id] : "transparent"}` }}
                />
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
function VerticalTimeline({ entries }: { entries: TimelineEntry[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 60%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <ol ref={ref} className="relative mx-auto max-w-2xl px-5 sm:px-8 lg:hidden">
      <div aria-hidden className="absolute bottom-0 left-[37px] top-0 w-px bg-line sm:left-[45px]" />
      <motion.div aria-hidden style={{ scaleY }} className="bg-brand absolute bottom-0 left-[36px] top-0 w-[3px] origin-top rounded-full sm:left-[44px]" />
      {entries.map((entry, i) => {
        const year = yearOf(entry.born);
        const era = eraForYear(year);
        const startsEra = i === 0 || eraForYear(yearOf(entries[i - 1]!.born))?.id !== era?.id;
        return (
          <li key={entry.id} className="relative pl-14">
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
              className="absolute left-[9px] top-[calc(50%+var(--offset,0px))] size-4 -translate-y-1/2 rounded-full border-2 border-bg"
              style={{
                background: era ? ERA_COLORS[era.id] : "var(--muted)",
                boxShadow: `0 0 14px ${era ? ERA_COLORS[era.id] : "transparent"}`,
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
              <TimelineCard entry={entry} compact />
            </motion.div>
          </li>
        );
      })}
    </ol>
  );
}

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  return (
    <>
      <HorizontalTimeline entries={entries} />
      <VerticalTimeline entries={entries} />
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
