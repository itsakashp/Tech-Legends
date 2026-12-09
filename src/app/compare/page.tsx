import { Scale } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ComparePicker } from "@/components/compare/compare-picker";
import { Reveal } from "@/components/motion/primitives";
import { pairSlug } from "@/lib/compare";
import { getTimeline } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Compare legends",
  description: "Put two tech legends side by side: lifespans, eras, fields, awards and how they were connected.",
  alternates: { canonical: "/compare" },
};

/** Pairs worth comparing; only ones whose legends exist are shown. */
const SUGGESTED: [string, string][] = [
  ["alan-turing", "john-von-neumann"],
  ["ada-lovelace", "charles-babbage"],
  ["steve-jobs", "bill-gates"],
  ["linus-torvalds", "richard-stallman"],
  ["grace-hopper", "john-backus"],
  ["geoffrey-hinton", "yann-lecun"],
  ["dennis-ritchie", "ken-thompson"],
  ["tim-berners-lee", "vint-cerf"],
];

type Props = { searchParams: Promise<{ a?: string; b?: string }> };

export default async function ComparePage({ searchParams }: Props) {
  const [{ a, b }, timeline] = await Promise.all([searchParams, getTimeline()]);
  const names = new Map(timeline.map((l) => [l.slug, l.name]));
  const suggestions = SUGGESTED.filter(([x, y]) => names.has(x) && names.has(y));

  return (
    <section className="mx-auto max-w-5xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <Reveal>
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <Scale className="size-4" /> Compare
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
          Side by <span className="text-gradient">side</span>
        </h1>
        <p className="mt-4 max-w-2xl text-muted">
          Pick two legends to see when they lived, where their work overlapped and how they were connected.
        </p>
      </Reveal>
      <div className="mt-10">
        <ComparePicker initialA={a} initialB={b} />
      </div>
      {suggestions.length > 0 && (
        <div className="mt-10">
          <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-muted">Try these</h2>
          <ul className="flex flex-wrap gap-2">
            {suggestions.map(([x, y]) => (
              <li key={`${x}-${y}`}>
                <Link
                  href={`/compare/${pairSlug(x, y)}`}
                  className="inline-flex rounded-full border border-line px-4 py-2 text-sm transition hover:border-violet/60 hover:bg-surface-2"
                >
                  {names.get(x)} <span className="mx-1.5 text-muted">vs</span> {names.get(y)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
