import type { Metadata } from "next";
import { Reveal } from "@/components/motion/primitives";
import { EraLegend, Timeline } from "@/components/timeline/timeline";
import { getTimelineEntries } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Timeline",
  description: "Two centuries of computing pioneers, ordered by birth year.",
};

export default async function TimelinePage() {
  const entries = (await getTimelineEntries()).filter((e) => e.born);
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
            Follow computing from Victorian mathematics to the open-source era. Every legend sits at the year they were born.
          </p>
          <div className="mt-6">
            <EraLegend />
          </div>
        </Reveal>
      </header>
      <div className="mt-6 lg:mt-0">
        <Timeline entries={entries} />
      </div>
    </section>
  );
}
