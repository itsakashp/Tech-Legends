import { ArrowRight, Route } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ComparePicker } from "@/components/compare/compare-picker";
import { Reveal } from "@/components/motion/primitives";
import { chainSlug } from "@/lib/degrees";
import { getSuggestedChains } from "@/lib/degrees-queries";

export const metadata: Metadata = {
  title: "Six degrees",
  description: "Pick any two tech legends and find the shortest chain of mentors, collaborators and influences between them.",
  alternates: { canonical: "/degrees" },
};

type Props = { searchParams: Promise<{ from?: string; to?: string }> };

export default async function DegreesPage({ searchParams }: Props) {
  const [{ from, to }, suggestions] = await Promise.all([searchParams, getSuggestedChains(4)]);

  return (
    <section className="mx-auto max-w-5xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <Reveal>
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <Route className="size-4" /> Six degrees
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
          How are they <span className="text-gradient">connected?</span>
        </h1>
        <p className="mt-4 max-w-2xl text-muted">
          Pick two legends and follow the shortest chain of mentors, collaborators and influences from one to the other.
          Every link is a connection someone added on a legend&apos;s page.
        </p>
      </Reveal>
      <div className="mt-10">
        <ComparePicker initialA={from} initialB={to} mode="degrees" />
      </div>
      {suggestions.length > 0 && (
        <div className="mt-10">
          <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-muted">The longest chains so far</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {suggestions.map((s) => (
              <li key={`${s.a.slug}-${s.b.slug}`}>
                <Link
                  href={`/degrees/${chainSlug(s.a.slug, s.b.slug)}`}
                  className="glass group flex items-center justify-between gap-3 rounded-[22px] p-4 transition hover:border-violet/50"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {s.a.name} <ArrowRight className="mx-1 inline size-4 text-muted" /> {s.b.name}
                    </span>
                    <span className="font-mono text-xs text-lime">{s.length} steps</span>
                  </span>
                  <Route className="size-5 shrink-0 text-muted transition group-hover:text-fg" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
