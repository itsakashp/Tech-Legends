import { ArrowLeftRight, ArrowUpRight, Scale, Waypoints } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ComparePicker } from "@/components/compare/compare-picker";
import { PortraitFallback } from "@/components/legends/legend-card";
import { Reveal } from "@/components/motion/primitives";
import { cn } from "@/lib/cn";
import { compareLives, livesSentence, pairSlug, parsePair, shared } from "@/lib/compare";
import { getComparison } from "@/lib/compare-queries";
import { kindInfo } from "@/lib/connections";
import { chainSlug } from "@/lib/degrees";
import { eraForYear } from "@/lib/constants";
import { ageLabel, formatDate, lifespanLabel, yearOf } from "@/lib/format";
import { portrait } from "@/lib/images/url";

type Props = { params: Promise<{ pair: string }> };

async function load(params: Props["params"]) {
  const pair = parsePair((await params).pair);
  return pair ? getComparison(pair[0], pair[1]) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  if (!data) return { title: "Compare legends" };
  const lives = compareLives(data.a, data.b);
  return {
    title: `${data.a.name} vs ${data.b.name}`,
    description: lives ? livesSentence([data.a.name, data.b.name], lives) : `${data.a.name} and ${data.b.name}, side by side.`,
    alternates: { canonical: `/compare/${pairSlug(data.a.slug, data.b.slug)}` },
  };
}

function Row({ label, a, b }: { label: string; a: ReactNode; b: ReactNode }) {
  return (
    <div className="border-t border-line py-4 first:border-t-0">
      <dt className="mb-2 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-muted">{label}</dt>
      <dd className="grid grid-cols-2 gap-4 text-sm sm:gap-8 sm:text-base">
        <div className="min-w-0 text-right">{a}</div>
        <div className="min-w-0">{b}</div>
      </dd>
    </div>
  );
}

function Chips({ items, common, align }: { items: string[]; common: string[]; align: "left" | "right" }) {
  if (items.length === 0) return <span className="text-muted">None listed</span>;
  return (
    <span className={cn("flex flex-wrap gap-1.5", align === "right" && "justify-end")}>
      {items.map((x) => (
        <span
          key={x}
          className={cn(
            "rounded-full border px-2.5 py-0.5 text-xs",
            common.includes(x) ? "border-lime/60 bg-lime/10 text-fg" : "border-line text-muted",
          )}
        >
          {x}
        </span>
      ))}
    </span>
  );
}

export default async function ComparePairPage({ params }: Props) {
  const data = await load(params);
  if (!data) notFound();
  const { a, b, direct, mutual } = data;
  const lives = compareLives(a, b);
  const commonFields = shared(a.fields, b.fields);
  const commonAwards = shared(a.awards, b.awards);
  const pct = (y: number) => (lives ? ((y - lives.axis.from) / (lives.axis.to - lives.axis.from)) * 100 : 0);
  const ticks = lives
    ? Array.from({ length: 6 }, (_, i) => Math.round(lives.axis.from + ((lives.axis.to - lives.axis.from) * i) / 5))
    : [];

  return (
    <section className="mx-auto max-w-5xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <Reveal>
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <Scale className="size-4" /> Compare
        </p>
        <h1 className="mt-3 font-display text-[clamp(2rem,5vw,3.8rem)] font-bold leading-tight">
          {a.name} <span className="text-gradient">vs</span> {b.name}
        </h1>
        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          <Link href={`/compare/${pairSlug(b.slug, a.slug)}`} className="inline-flex items-center gap-1.5 text-muted hover:text-fg">
            <ArrowLeftRight className="size-4" /> Swap sides
          </Link>
          <Link href={`/compare?a=${a.slug}&b=${b.slug}`} className="text-muted hover:text-fg">
            Choose someone else
          </Link>
        </div>
      </Reveal>

      <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-8">
        {[a, b].map((l) => (
          <Link key={l.id} href={`/legends/${l.slug}`} className="glass group overflow-hidden rounded-[28px] transition hover:border-violet/50">
            <div className="relative aspect-square">
              {l.image ? (
                <Image src={portrait(l.image, "1:1")} alt={l.name} fill sizes="(min-width: 640px) 45vw, 50vw" className="object-cover" priority />
              ) : (
                <PortraitFallback name={l.name} />
              )}
            </div>
            <div className="p-4 sm:p-5">
              <p className="font-mono text-xs text-muted">{lifespanLabel(l.born, l.died)}</p>
              <h2 className="mt-1 font-display text-lg font-semibold leading-tight sm:text-2xl">{l.name}</h2>
              {l.knownFor && <p className="mt-1 line-clamp-3 text-xs text-muted sm:text-sm">{l.knownFor}</p>}
              <span className="mt-3 inline-flex items-center gap-1 text-xs text-fg sm:text-sm">
                Read their story <ArrowUpRight className="size-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>

      {lives && (
        <div className="glass mt-8 rounded-[28px] p-5 sm:p-7">
          <h2 className="font-display text-xl font-semibold">Their lives</h2>
          <p className="mt-1 text-sm text-muted">{livesSentence([a.name, b.name], lives)}</p>
          <div className="relative mt-6 space-y-3">
            {lives.overlap > 0 && (
              <div
                aria-hidden
                className="absolute -bottom-1 -top-1 rounded-lg bg-lime/10 ring-1 ring-lime/30"
                style={{
                  left: `${pct(Math.max(lives.a.from, lives.b.from))}%`,
                  width: `${pct(Math.min(lives.a.to, lives.b.to)) - pct(Math.max(lives.a.from, lives.b.from))}%`,
                }}
              />
            )}
            {([
              [a, lives.a, "bg-violet"],
              [b, lives.b, "bg-cyan"],
            ] as const).map(([l, life, color]) => (
              <div key={l.id} className="relative h-8">
                <div
                  className={cn("absolute inset-y-0 flex items-center rounded-full px-3 text-xs font-medium text-white", color, life.living && "rounded-r-none")}
                  style={{ left: `${pct(life.from)}%`, width: `${pct(life.to) - pct(life.from)}%` }}
                  title={`${l.name}: ${life.from}–${life.living ? "today" : life.to}`}
                >
                  <span className="truncate">{l.name}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between font-mono text-[11px] text-muted">
            {ticks.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </div>
      )}

      <dl className="glass mt-8 rounded-[28px] px-5 pb-1 pt-2 sm:px-7">
        <Row label="Born" a={formatDate(a.born)} b={formatDate(b.born)} />
        <Row
          label="Died"
          a={a.died ? formatDate(a.died) : <span className="text-lime">Living</span>}
          b={b.died ? formatDate(b.died) : <span className="text-lime">Living</span>}
        />
        <Row label={a.died && b.died ? "Lived" : "Age"} a={ageLabel(a.born, a.died) ?? "Unknown"} b={ageLabel(b.born, b.died) ?? "Unknown"} />
        <Row label="Birthplace" a={a.POB || "Unknown"} b={b.POB || "Unknown"} />
        <Row label="Era" a={eraForYear(yearOf(a.born))?.label ?? "Unknown"} b={eraForYear(yearOf(b.born))?.label ?? "Unknown"} />
        <Row
          label={commonFields.length ? `Fields · ${commonFields.length} shared` : "Fields"}
          a={<Chips items={a.fields} common={commonFields} align="right" />}
          b={<Chips items={b.fields} common={commonFields} align="left" />}
        />
        {(a.awards.length > 0 || b.awards.length > 0) && (
          <Row
            label={commonAwards.length ? `Awards · ${commonAwards.length} shared` : "Awards"}
            a={<Chips items={a.awards} common={commonAwards} align="right" />}
            b={<Chips items={b.awards} common={commonAwards} align="left" />}
          />
        )}
        <Row label="Favourites" a={a.favoriteCount} b={b.favoriteCount} />
        <Row label="Comments" a={a.commentCount} b={b.commentCount} />
      </dl>

      <div className="glass mt-8 rounded-[28px] p-5 sm:p-7">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
          <Waypoints className="size-5 text-violet" /> How they&apos;re connected
        </h2>
        {direct.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {direct.map((e) => {
              const info = kindInfo(e.kind);
              return (
                <li key={`${e.from}-${e.kind}`}>
                  <p>
                    {e.fromName} {info.verb} {e.toName}
                  </p>
                  {e.note && <p className="text-sm text-muted">{e.note}</p>}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">No direct connection is recorded between them.</p>
        )}
        {mutual.length > 0 && (
          <p className="mt-4 text-sm">
            <span className="text-muted">Both connected to </span>
            {mutual.map((m, i) => (
              <span key={m.slug}>
                <Link href={`/legends/${m.slug}`} className="font-medium underline-offset-4 hover:underline">
                  {m.name}
                </Link>
                {i < mutual.length - 1 ? ", " : ""}
              </span>
            ))}
          </p>
        )}
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link href={`/degrees/${chainSlug(a.slug, b.slug)}`} className="text-muted underline-offset-4 hover:text-fg hover:underline">
            Find the chain between them
          </Link>
          <Link href={`/connections?focus=${a.slug}`} className="text-muted underline-offset-4 hover:text-fg hover:underline">
            Explore the connections graph
          </Link>
        </p>
      </div>

      <div className="mt-12">
        <h2 className="mb-4 font-display text-xl font-semibold">Compare someone else</h2>
        <ComparePicker initialA={a.slug} />
      </div>
    </section>
  );
}
