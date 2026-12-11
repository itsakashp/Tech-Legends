import { ArrowDown, ArrowLeftRight, Route, Scale } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ComparePicker } from "@/components/compare/compare-picker";
import { ShareButton } from "@/components/legends/legend-actions";
import { PortraitFallback } from "@/components/legends/legend-card";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { pairSlug } from "@/lib/compare";
import { chainSlug } from "@/lib/degrees";
import { getChain } from "@/lib/degrees-queries";
import { siteUrl } from "@/lib/env";
import { lifespanLabel } from "@/lib/format";
import { portrait } from "@/lib/images/url";
import type { LegendCardData } from "@/lib/types";

type Props = { params: Promise<{ pair: string }> };

const stepsLabel = (n: number) => (n === 1 ? "Directly connected" : `${n} steps apart`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const chain = await getChain((await params).pair);
  if (!chain) return { title: "Six degrees" };
  const { a, b, steps } = chain;
  return {
    title: `${a.name} to ${b.name}`,
    description: steps
      ? `${stepsLabel(steps.length)}: the chain of mentors, collaborators and influences from ${a.name} to ${b.name}.`
      : `${a.name} and ${b.name} aren't linked by recorded connections yet.`,
    alternates: { canonical: `/degrees/${chainSlug(a.slug, b.slug)}` },
  };
}

function Person({ legend }: { legend: LegendCardData }) {
  return (
    <Link href={`/legends/${legend.slug}`} className="glass group flex items-center gap-4 rounded-[24px] p-3 pr-5 transition hover:border-violet/50">
      <span className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-surface-2">
        {legend.image ? (
          <Image src={portrait(legend.image, "1:1")} alt="" fill sizes="56px" className="object-cover" />
        ) : (
          <PortraitFallback name={legend.name} className="[&_span]:text-lg" />
        )}
      </span>
      <span className="min-w-0">
        <span className="block font-display text-lg font-semibold leading-tight group-hover:text-lime">{legend.name}</span>
        <span className="block truncate text-sm text-muted">{legend.knownFor || lifespanLabel(legend.born, legend.died)}</span>
      </span>
    </Link>
  );
}

export default async function ChainPage({ params }: Props) {
  const chain = await getChain((await params).pair);
  if (!chain) notFound();
  const { a, b, steps, connections } = chain;
  const url = `${siteUrl()}/degrees/${chainSlug(a.slug, b.slug)}`;

  return (
    <section className="mx-auto max-w-3xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <Reveal>
        <Link href="/degrees" className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <Route className="size-4" /> Six degrees
        </Link>
        <h1 className="mt-3 font-display text-[clamp(2rem,5vw,3.6rem)] font-bold leading-[1.05]">
          {a.name} <span className="text-gradient">→</span> {b.name}
        </h1>
        <p className="mt-3 text-lg text-muted">{steps ? stepsLabel(steps.length) : "Not connected yet"}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <ShareButton title={`${a.name} to ${b.name}`} text={`How ${a.name} connects to ${b.name}, on Tech Legends`} url={url} />
          <Button asChild variant="secondary">
            <Link href={`/degrees/${chainSlug(b.slug, a.slug)}`}>
              <ArrowLeftRight /> Reverse
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href={`/compare/${pairSlug(a.slug, b.slug)}`}>
              <Scale /> Compare them
            </Link>
          </Button>
        </div>
      </Reveal>

      {steps ? (
        <Stagger className="mt-10">
          <StaggerItem>
            <Person legend={a} />
          </StaggerItem>
          {steps.map((step, i) => (
            <StaggerItem key={`${step.person.id}-${i}`}>
              <div className="flex gap-4 py-2 pl-9">
                <span className="w-px shrink-0 bg-gradient-to-b from-violet/70 to-cyan/70" aria-hidden />
                <p className="py-2 text-sm">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-lime/40 bg-lime/10 px-3 py-1 font-mono text-xs text-lime">
                    <ArrowDown className="size-3.5" /> {step.phrase}
                  </span>
                  {step.note && <span className="mt-1.5 block max-w-md text-muted">{step.note}</span>}
                </p>
              </div>
              <Person legend={step.person} />
            </StaggerItem>
          ))}
        </Stagger>
      ) : (
        <div className="glass mt-10 rounded-[28px] p-6 sm:p-8">
          <p>
            No chain of recorded connections links them yet. <Link href={`/legends/${a.slug}`} className="font-medium underline-offset-4 hover:underline">{a.name}</Link>{" "}
            has {connections.a === 1 ? "1 connection" : `${connections.a} connections`} and{" "}
            <Link href={`/legends/${b.slug}`} className="font-medium underline-offset-4 hover:underline">{b.name}</Link> has{" "}
            {connections.b === 1 ? "1" : connections.b}.
          </p>
          <p className="mt-3 text-sm text-muted">Know how they were linked? Add a connection on either legend&apos;s page and the chain will appear here.</p>
        </div>
      )}

      <div className="mt-14">
        <h2 className="mb-4 font-display text-xl font-semibold">Try another pair</h2>
        <ComparePicker initialA={a.slug} mode="degrees" />
      </div>
    </section>
  );
}
