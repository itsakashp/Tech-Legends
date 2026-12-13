import { ArrowLeft, ArrowUpRight, Layers, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CollectionCard } from "@/components/collections/collection-card";
import { JsonLd } from "@/components/json-ld";
import { ShareButton } from "@/components/legends/legend-actions";
import { LegendCard } from "@/components/legends/legend-card";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { MilestoneCard } from "@/components/timeline/timeline";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/chip";
import { siteUrl } from "@/lib/env";
import { getFieldPage } from "@/lib/field-queries";
import { fieldSlug } from "@/lib/fields";
import { breadcrumbList, itemList } from "@/lib/structured-data";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getFieldPage((await params).slug);
  if (!page) return { title: "Field not found" };
  const names = page.legends.slice(0, 5).map((l) => l.name);
  return {
    title: `${page.field} legends`,
    description: names.length ? `${page.blurb} Meet ${names.join(", ")} and more.` : page.blurb,
    alternates: { canonical: `/fields/${page.slug}` },
  };
}

function SectionTitle({ children, note }: { children: ReactNode; note?: string }) {
  return (
    <div className="mb-6 mt-16 flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="font-display text-2xl font-semibold sm:text-3xl">{children}</h2>
      {note && <p className="text-sm text-muted">{note}</p>}
    </div>
  );
}

export default async function FieldPage({ params }: Props) {
  const page = await getFieldPage((await params).slug);
  if (!page) notFound();
  const span = page.from && page.to ? (page.from === page.to ? `born ${page.from}` : `born ${page.from}–${page.to}`) : null;

  return (
    <section className="mx-auto max-w-7xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <JsonLd
        data={[
          itemList(siteUrl(), {
            name: `${page.field} legends`,
            description: page.blurb,
            path: `/fields/${page.slug}`,
            items: page.legends.map((l) => ({ name: l.name, path: `/legends/${l.slug}` })),
          }),
          breadcrumbList(siteUrl(), [
            { name: "Fields", path: "/fields" },
            { name: page.field, path: `/fields/${page.slug}` },
          ]),
        ]}
      />
      <Link href="/fields" className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-fg">
        <ArrowLeft className="size-4" /> All fields
      </Link>
      <Reveal className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
            <Layers className="size-4" /> {page.legends.length === 1 ? "1 legend" : `${page.legends.length} legends`}
            {span && <span className="text-muted">· {span}</span>}
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">{page.field}</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">{page.blurb}</p>
          {page.related.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-muted">
              Often crosses into
              {page.related.map((f) => (
                <Link key={f} href={`/fields/${fieldSlug(f)}`}>
                  <Tag className="transition hover:border-violet/60 hover:text-fg">{f}</Tag>
                </Link>
              ))}
            </div>
          )}
        </div>
        <ShareButton title={`${page.field} legends`} text={`Pioneers of ${page.field} on Tech Legends`} url={`${siteUrl()}/fields/${page.slug}`} />
      </Reveal>

      {page.legends.length > 0 ? (
        <>
          <SectionTitle note="In order of birth">The legends</SectionTitle>
          <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {page.legends.map((legend, i) => (
              <StaggerItem key={legend.id}>
                <LegendCard legend={legend} priority={i < 4} morph />
              </StaggerItem>
            ))}
          </Stagger>
        </>
      ) : (
        <div className="glass mt-12 rounded-[28px] p-8 text-center">
          <p className="text-muted">No legends in this field yet.</p>
          <Button asChild className="mt-4">
            <Link href="/legends/new">
              <Plus /> Add a legend
            </Link>
          </Button>
        </div>
      )}

      {page.milestones.length > 0 && (
        <>
          <SectionTitle note={`${page.milestones.length} moments, oldest first`}>Milestones by these legends</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {page.milestones.map((m) => (
              <MilestoneCard key={m.slug} milestone={m} compact />
            ))}
          </div>
        </>
      )}

      {page.collections.length > 0 && (
        <>
          <SectionTitle>In collections</SectionTitle>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {page.collections.map((c) => (
              <CollectionCard key={c.slug} collection={c} />
            ))}
          </div>
        </>
      )}

      {page.legends.length > 0 && (
        <p className="mt-14 text-center">
          <Link
            href={`/legends?field=${encodeURIComponent(page.field)}`}
            className="inline-flex items-center gap-1.5 text-sm text-muted underline-offset-4 transition hover:text-fg hover:underline"
          >
            Search and sort these legends <ArrowUpRight className="size-4" />
          </Link>
        </p>
      )}
    </section>
  );
}
