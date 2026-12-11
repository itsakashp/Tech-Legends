import { BornTodaySection } from "@/components/birthdays/birthdays";
import { CollectionsSection } from "@/components/collections/collections-section";
import { DailyGameTeaser } from "@/components/game/daily-teaser";
import { Hero } from "@/components/home/hero";
import {
  ContributeCta,
  FeaturedGrid,
  FieldsCloud,
  LegendOfTheDay,
  NameMarquee,
  StatsBand,
  TimelineTeaser,
} from "@/components/home/sections";
import { JsonLd } from "@/components/json-ld";
import { monthDayOf } from "@/lib/birthdays";
import { listCollections } from "@/lib/collection-queries";
import { FIELDS } from "@/lib/constants";
import { siteUrl } from "@/lib/env";
import { getFeatured, getLegendDetail, getLegendOfTheDay, getStats, getTimeline } from "@/lib/queries";

export default async function HomePage() {
  const [timeline, stats, featured, daily, collections] = await Promise.all([
    getTimeline(),
    getStats(),
    getFeatured(6),
    getLegendOfTheDay(),
    listCollections(),
  ]);
  const dailyDetail = daily ? await getLegendDetail(daily.slug, null) : null;
  const fieldCounts = FIELDS.map((name) => ({ name, count: timeline.filter((l) => l.fields.includes(name)).length })).filter(
    (f) => f.count > 0,
  );
  const nodes = timeline.map(({ name, slug, image }) => ({ name, slug, image }));

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Tech Legends",
          url: `${siteUrl()}/`,
          description: "A tribute to the people who built computing, from the first algorithm to the web in your pocket.",
        }}
      />
      <Hero nodes={nodes} count={stats.legends} />
      <div className="space-y-28 sm:space-y-36">
        <StatsBand stats={stats} />
        <BornTodaySection legends={timeline} serverToday={monthDayOf(new Date())} />
        <DailyGameTeaser />
        {dailyDetail && <LegendOfTheDay legend={dailyDetail} />}
        {featured.length > 0 && <FeaturedGrid legends={featured} />}
        {collections.length > 0 && <CollectionsSection collections={collections} />}
        {timeline.length > 0 && <NameMarquee legends={timeline} />}
        <TimelineTeaser legends={timeline} />
        {fieldCounts.length > 0 && <FieldsCloud fields={fieldCounts} />}
        <ContributeCta />
      </div>
    </>
  );
}
