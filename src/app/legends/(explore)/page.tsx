import type { Metadata } from "next";
import { Suspense } from "react";
import { ExploreControls, ExploreResults, type ExploreParams } from "@/components/legends/explore";
import { SORTS, type SortId } from "@/lib/constants";
import { listLegends } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Explore legends",
  description: "Search and filter the pioneers of computing by field, era and popularity.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function ExplorePage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 80);
  // Searches are ranked by relevance unless another order is chosen.
  const sort = (SORTS.some((s) => s.id === one(sp.sort)) ? one(sp.sort) : q ? "relevance" : "timeline") as SortId;
  const params: ExploreParams = {
    q,
    field: one(sp.field).slice(0, 60),
    era: one(sp.era).slice(0, 30),
    sort,
    view: one(sp.view) === "list" ? "list" : "grid",
  };
  const { items, total, hasMore } = await listLegends({ ...params, page: 1 });
  const key = JSON.stringify(params);

  return (
    <section className="mx-auto max-w-7xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <header className="mb-8 sm:mb-10">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-lime">The collection</p>
        <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
          Explore the <span className="text-gradient">legends</span>
        </h1>
      </header>
      <Suspense>
        <ExploreControls params={params} total={total} />
      </Suspense>
      <div className="mt-8">
        <ExploreResults key={key} initial={items} hasMore={hasMore} params={params} />
      </div>
    </section>
  );
}
