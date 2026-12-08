import { ChevronLeft, ChevronRight, PartyPopper } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BirthdayCalendar, BirthdayCard, UpcomingBirthdays } from "@/components/birthdays/birthdays";
import { ShareButton } from "@/components/legends/legend-actions";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { getBirthdayCalendar, getBornOn, getUpcomingBirthdays } from "@/lib/birthday-queries";
import { formatMonthDay, monthDayOf, monthDaySlug, parseMonthDaySlug, shiftMonthDay } from "@/lib/birthdays";
import { siteUrl } from "@/lib/env";

type Props = { params: Promise<{ date: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const md = parseMonthDaySlug((await params).date);
  if (!md) return { title: "Born on this day" };
  const legends = await getBornOn(md);
  const label = formatMonthDay(md);
  const names = legends.map((l) => `${l.name} (${new Date(l.born!).getUTCFullYear()})`);
  return {
    title: `Born on ${label}`,
    description: names.length
      ? `Tech legends born on ${label}: ${names.join(", ")}.`
      : `No tech legends in our collection were born on ${label}. See the full birthday calendar.`,
    alternates: { canonical: `/born/${monthDaySlug(md)}` },
  };
}

export default async function BornOnPage({ params }: Props) {
  const md = parseMonthDaySlug((await params).date);
  if (!md) notFound();
  const now = new Date();
  const today = monthDayOf(now);
  const [legends, upcoming, calendar] = await Promise.all([getBornOn(md), getUpcomingBirthdays(md, 4), getBirthdayCalendar()]);
  const label = formatMonthDay(md);
  const prev = shiftMonthDay(md, -1);
  const next = shiftMonthDay(md, 1);
  // Anniversaries are counted against the next occurrence of this date.
  const year = now.getUTCFullYear() + (md.month < today.month || (md.month === today.month && md.day < today.day) ? 1 : 0);

  return (
    <section className="mx-auto max-w-6xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <Reveal>
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <PartyPopper className="size-4" /> Born on this day
        </p>
        <div className="mt-3 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <h1 className="font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
            Born on <span className="text-gradient">{label}</span>
          </h1>
          <div className="flex items-center gap-2">
            <Link
              href={`/born/${monthDaySlug(prev)}`}
              aria-label={`Previous day, ${formatMonthDay(prev)}`}
              className="glass grid size-11 place-items-center rounded-full transition hover:bg-surface-2"
            >
              <ChevronLeft className="size-5" />
            </Link>
            <Link href="/born" className="glass inline-flex h-11 items-center rounded-full px-4 text-sm transition hover:bg-surface-2">
              Today
            </Link>
            <Link
              href={`/born/${monthDaySlug(next)}`}
              aria-label={`Next day, ${formatMonthDay(next)}`}
              className="glass grid size-11 place-items-center rounded-full transition hover:bg-surface-2"
            >
              <ChevronRight className="size-5" />
            </Link>
            {legends.length > 0 && (
              <ShareButton
                title={`Born on ${label}`}
                text={`${legends.map((l) => l.name).join(", ")}: born on ${label}`}
                url={`${siteUrl()}/born/${monthDaySlug(md)}`}
              />
            )}
          </div>
        </div>
      </Reveal>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Stagger className="space-y-3">
          {legends.map((l) => (
            <StaggerItem key={l.id}>
              <BirthdayCard legend={l} year={year} highlight />
            </StaggerItem>
          ))}
          {legends.length === 0 && (
            <p className="glass rounded-[28px] p-6 text-muted">
              None of our legends were born on {label}. Know one who was?{" "}
              <Link href="/legends/new" className="text-fg underline-offset-4 hover:underline">
                Add them
              </Link>
              .
            </p>
          )}
        </Stagger>
        <UpcomingBirthdays upcoming={upcoming} />
      </div>

      <div className="mt-20">
        <h2 className="mb-6 font-display text-2xl font-bold">Birthday calendar</h2>
        <BirthdayCalendar days={calendar} current={md} />
      </div>
    </section>
  );
}
