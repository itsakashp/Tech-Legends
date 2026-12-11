import { Globe2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BirthMap } from "@/components/map/birth-map";
import { Reveal } from "@/components/motion/primitives";
import { EraLegend } from "@/components/timeline/timeline";
import { getBirthMap } from "@/lib/map-queries";

export const metadata: Metadata = {
  title: "Birthplace map",
  description: "Where the people who built computing were born, on a world map, from London and Budapest to Taipei and San Francisco.",
  alternates: { canonical: "/map" },
};

type Props = { searchParams: Promise<{ focus?: string }> };

export default async function MapPage({ searchParams }: Props) {
  const [{ focus }, map] = await Promise.all([searchParams, getBirthMap()]);

  return (
    <section className="mx-auto max-w-7xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <Reveal>
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <Globe2 className="size-4" /> Birthplace map
        </p>
        <h1 className="mt-3 max-w-4xl font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
          Where the legends <span className="text-gradient">were born</span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted">
          {map.points.length} of {map.total} legends, placed by birthplace. Dots are coloured by era; numbers mark places where
          several were born close together.
        </p>
        <div className="mt-6">
          <EraLegend />
        </div>
      </Reveal>

      <div className="glass mt-8 rounded-[28px] p-3 sm:p-5">
        <BirthMap width={map.width} height={map.height} outline={map.outline} regions={map.regions} points={map.points} focus={focus} />
      </div>
      <p className="mt-3 text-xs text-muted">Birthplace coordinates from Wikidata. Land outlines from Natural Earth.</p>

      <section aria-labelledby="countries-heading" className="mt-16">
        <h2 id="countries-heading" className="mb-6 font-display text-2xl font-semibold sm:text-3xl">
          By country
        </h2>
        <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
          {map.countries.map(({ country, people }) => (
            <div key={country} className="mb-5 break-inside-avoid">
              <h3 className="flex items-baseline justify-between gap-3 border-b border-line pb-1.5 font-medium">
                {country} <span className="font-mono text-xs text-muted">{people.length}</span>
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {people.map((p, i) => (
                  <span key={p.slug}>
                    <Link href={`/map?focus=${p.slug}`} className="text-fg/90 underline-offset-4 hover:text-lime hover:underline">
                      {p.name}
                    </Link>
                    {i < people.length - 1 ? ", " : ""}
                  </span>
                ))}
              </p>
            </div>
          ))}
        </div>
      </section>
    </section>
  );
}
