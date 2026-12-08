"use client";

import { ArrowRight, CalendarDays, Cake, PartyPopper } from "lucide-react";
import { useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShareButton } from "@/components/legends/legend-actions";
import { PortraitFallback } from "@/components/legends/legend-card";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import {
  anniversaryYears,
  bornOn,
  formatMonthDay,
  localMonthDay,
  MONTHS,
  monthDaySlug,
  upcomingBirthdays,
  type MonthDay,
} from "@/lib/birthdays";
import { cn } from "@/lib/cn";
import { portrait } from "@/lib/images/url";
import type { LegendCardData } from "@/lib/types";

function anniversaryLabel(legend: LegendCardData, year: number) {
  const years = anniversaryYears(legend.born!, year);
  if (legend.died) return `Born ${years} years ago today`;
  return `Turns ${years} today`;
}

export function BirthdayCard({ legend, year, highlight }: { legend: LegendCardData; year: number; highlight?: boolean }) {
  return (
    <Link
      href={`/legends/${legend.slug}`}
      className={cn(
        "glass group flex items-center gap-4 rounded-[28px] p-3 pr-5 transition hover:border-violet/50 sm:gap-6 sm:p-4",
        highlight && "glow-border",
      )}
    >
      <div className="relative size-24 shrink-0 overflow-hidden rounded-[20px] sm:size-32">
        {legend.image ? (
          <Image
            src={portrait(legend.image, "1:1")}
            alt={legend.name}
            fill
            sizes="128px"
            className="skeleton object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <PortraitFallback name={legend.name} className="[&_span]:text-3xl" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-lime">
          <Cake className="size-3.5" /> {anniversaryLabel(legend, year)}
        </p>
        <h3 className="mt-1.5 font-display text-xl font-semibold leading-tight sm:text-2xl">{legend.name}</h3>
        {legend.knownFor && <p className="mt-1 line-clamp-2 text-sm text-muted">{legend.knownFor}</p>}
        {legend.POB && <p className="mt-1 hidden text-xs text-muted sm:block">Born in {legend.POB}</p>}
      </div>
      <ArrowRight className="hidden size-5 shrink-0 text-muted transition group-hover:translate-x-1 group-hover:text-fg sm:block" />
    </Link>
  );
}

type Upcoming = { legend: LegendCardData; on: MonthDay; daysAhead: number };

export function UpcomingBirthdays({ upcoming }: { upcoming: Upcoming[] }) {
  if (upcoming.length === 0) return null;
  return (
    <div>
      <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-muted">Coming up</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {upcoming.map(({ legend, on, daysAhead }) => (
          <li key={legend.id}>
            <Link
              href={`/born/${monthDaySlug(on)}`}
              className="glass flex items-center gap-3 rounded-2xl p-2.5 pr-4 transition hover:border-violet/40"
            >
              <span className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-surface-2">
                {legend.image && <Image src={portrait(legend.image, "1:1")} alt="" fill sizes="44px" className="object-cover" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{legend.name}</span>
                <span className="block text-xs text-muted">{formatMonthDay(on)}</span>
              </span>
              <span className="shrink-0 font-mono text-[11px] text-muted">
                {daysAhead === 1 ? "tomorrow" : `in ${daysAhead} days`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const subscribe = () => () => {};

/**
 * Home page section: today's birthdays, or the next ones when nobody was born today. The server renders
 * its own (UTC) date; after hydration it switches to the visitor's local date.
 */
export function BornTodaySection({ legends, serverToday }: { legends: LegendCardData[]; serverToday: MonthDay }) {
  const local = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(localMonthDay()),
    () => JSON.stringify(serverToday),
  );
  const today = JSON.parse(local) as MonthDay;
  const born = bornOn(legends, today);
  const upcoming = upcomingBirthdays(legends, today, 4);
  const year = new Date().getFullYear();
  const slug = monthDaySlug(today);
  return (
    <section className="mx-auto max-w-7xl px-5 sm:px-8">
      <Reveal className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
            <PartyPopper className="size-4" /> Born on this day · {formatMonthDay(today)}
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-[clamp(2rem,5vw,3.4rem)] font-bold leading-[1.02]">
            {born.length > 0 ? (
              <>
                Happy birthday, <span className="text-gradient">{born.map((l) => l.name.split(" ").at(-1)).join(" & ")}</span>
              </>
            ) : (
              <>
                No legends were born <span className="text-gradient">today</span>
              </>
            )}
          </h2>
        </div>
        <div className="flex gap-2">
          {born.length > 0 && (
            <ShareButton
              title={`Born on ${formatMonthDay(today)}`}
              text={`${born.map((l) => l.name).join(", ")}: born on ${formatMonthDay(today)}`}
              url={`${typeof window === "undefined" ? "" : window.location.origin}/born/${slug}`}
            />
          )}
          <Link
            href={`/born/${slug}`}
            className="glass inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm transition hover:bg-surface-2"
          >
            <CalendarDays className="size-4" /> Birthday calendar
          </Link>
        </div>
      </Reveal>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Stagger key={slug} className="space-y-3">
          {born.map((l) => (
            <StaggerItem key={l.id}>
              <BirthdayCard legend={l} year={year} highlight />
            </StaggerItem>
          ))}
          {born.length === 0 && (
            <p className="glass rounded-[28px] p-6 text-muted">Check back tomorrow, or see whose birthday is coming up next.</p>
          )}
        </Stagger>
        <UpcomingBirthdays upcoming={upcoming} />
      </div>
    </section>
  );
}

/** Year at a glance: every day with a legend's birthday, linked to its page. */
export function BirthdayCalendar({ days, current }: { days: { month: number; day: number; count: number }[]; current: MonthDay }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {MONTHS.map((name, i) => {
        const inMonth = days.filter((d) => d.month === i + 1);
        return (
          <div key={name} className="glass rounded-3xl p-4">
            <p className="font-display text-sm font-semibold capitalize">{name}</p>
            {inMonth.length === 0 ? (
              <p className="mt-2 text-xs text-muted">No birthdays yet</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {inMonth.map((d) => {
                  const active = d.month === current.month && d.day === current.day;
                  return (
                    <Link
                      key={d.day}
                      href={`/born/${monthDaySlug(d)}`}
                      title={`${d.count} legend${d.count === 1 ? "" : "s"} born on ${formatMonthDay(d)}`}
                      className={cn(
                        "grid size-9 place-items-center rounded-xl border text-xs tabular-nums transition",
                        active ? "border-transparent bg-primary text-primary-fg" : "border-line hover:border-violet/60 hover:text-fg",
                        d.count > 1 && !active && "text-lime",
                      )}
                    >
                      {d.day}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
