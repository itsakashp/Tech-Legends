import type { Metadata } from "next";
import { Reveal } from "@/components/motion/primitives";
import { EraLegend, Timeline, type TimelineMilestone } from "@/components/timeline/timeline";
import { MILESTONES } from "@/lib/milestones";
import { getTimelineEntries } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Timeline",
  description: "Two centuries of computing: the pioneers by birth year, and the inventions, papers and moments that changed everything.",
};

export default async function TimelinePage() {
  const all = await getTimelineEntries();
  const entries = all.filter((e) => e.born);
  const people = new Map(all.map((e) => [e.slug, { slug: e.slug, name: e.name, image: e.image }]));
  const milestones: TimelineMilestone[] = MILESTONES.map((m) => ({
    ...m,
    people: m.legends.flatMap((slug) => (people.has(slug) ? [people.get(slug)!] : [])),
  }));
  const first = entries[0]?.born ? new Date(entries[0].born).getUTCFullYear() : null;
  const last = entries.at(-1)?.born ? new Date(entries.at(-1)!.born!).getUTCFullYear() : null;

  return (
    <section className="pt-28 sm:pt-32">
      <header className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-lime">Timeline</p>
          <h1 className="mt-3 max-w-4xl font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
            {first && last ? (
              <>
                {first} <span className="text-gradient">→</span> {last}
              </>
            ) : (
              "Through the ages"
            )}
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-muted">
            Follow computing from Victorian mathematics to modern AI. Legends sit at the year they were born, alongside the
            inventions, papers and moments that changed everything.
          </p>
          <div className="mt-6">
            <EraLegend />
          </div>
        </Reveal>
      </header>
      <div className="mt-6 lg:mt-0">
        <Timeline entries={entries} milestones={milestones} />
      </div>
    </section>
  );
}
