import {
  ArrowLeft,
  ArrowRight,
  Award,
  Cake,
  History,
  Hourglass,
  Library,
  MapPin,
  Milestone,
  PencilLine,
  Quote,
  Route,
  Scale,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Comments } from "@/components/comments/comments";
import { JsonLd } from "@/components/json-ld";
import { LegendConnections } from "@/components/connections/legend-connections";
import { Gallery } from "@/components/legends/gallery";
import { FavoriteButton, OwnerActions, ShareButton } from "@/components/legends/legend-actions";
import { LegendCard } from "@/components/legends/legend-card";
import { LegendGaps } from "@/components/legends/legend-gaps";
import { LegendSources } from "@/components/legends/legend-sources";
import { ParallaxPortrait } from "@/components/legends/legend-hero";
import { Reveal, ScrollProgress, SplitText, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/chip";
import { getCurrentUser } from "@/lib/auth/session";
import { getOpenCitations } from "@/lib/citation-queries";
import { getCollectionsFor } from "@/lib/collection-queries";
import { getLegendConnections } from "@/lib/connection-queries";
import { milestonesFor } from "@/lib/milestones";
import { getRevisionCounts } from "@/lib/revision-queries";
import { citationParts, referencesFor } from "@/lib/sources";
import { breadcrumbList } from "@/lib/structured-data";
import { isObjectId } from "@/lib/db";
import { siteUrl } from "@/lib/env";
import { fieldSlug } from "@/lib/fields";
import { gapsOf } from "@/lib/help-wanted";
import { ageLabel, formatDate, lifespanLabel, timeAgo } from "@/lib/format";
import { findLegendRef, findMovedLegend, getLegendDetail, getNeighbors, getRelated } from "@/lib/queries";
import { wikidataUrl } from "@/lib/wikidata";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const legend = await getLegendDetail(slug, null);
  if (!legend) return { title: "Legend not found" };
  const description = legend.knownFor ? `${legend.knownFor}. ${legend.excerpt}` : legend.excerpt;
  return {
    title: legend.name,
    description,
    alternates: { canonical: `/legends/${legend.slug}` },
    openGraph: { title: `${legend.name} · Tech Legends`, description, type: "profile" },
  };
}

export default async function LegendPage({ params }: Props) {
  const { slug } = await params;
  if (isObjectId(slug)) {
    const ref = await findLegendRef(slug);
    if (ref?.slug) permanentRedirect(`/legends/${ref.slug}`);
  }
  const viewer = await getCurrentUser();
  const legend = await getLegendDetail(slug, viewer);
  if (!legend) {
    const moved = isObjectId(slug) ? null : await findMovedLegend(slug);
    if (moved) permanentRedirect(`/legends/${moved}`);
    notFound();
  }
  const milestones = milestonesFor(legend.slug);
  const [{ prev, next }, related, connections, collections, revisions, flags] = await Promise.all([
    getNeighbors(legend.id),
    getRelated(legend, 4),
    getLegendConnections(legend.id, viewer),
    getCollectionsFor(legend.id),
    getRevisionCounts(legend.id),
    getOpenCitations(legend.id),
  ]);
  const references = referencesFor(legend.sourceUrl, legend.sources);
  const gaps = gapsOf({
    images: legend.images.length,
    knownFor: legend.knownFor,
    fields: legend.fields,
    about: legend.about,
    POB: legend.POB,
    quote: legend.quote,
    sourceUrl: legend.sourceUrl,
    sources: legend.sources,
    openFlags: flags.length,
    connections: connections.groups.reduce((n, g) => n + g.items.length, 0),
  });
  const paragraphs = legend.about.split(/\n{2,}|\r\n\r\n/).map((p) => p.trim()).filter(Boolean);
  const age = ageLabel(legend.born, legend.died);
  const loginHref = `/login?next=${encodeURIComponent(`/legends/${legend.slug}`)}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: legend.name,
    description: legend.knownFor || legend.excerpt,
    ...(legend.born ? { birthDate: legend.born.slice(0, 10) } : {}),
    ...(legend.died ? { deathDate: legend.died.slice(0, 10) } : {}),
    ...(legend.POB ? { birthPlace: legend.POB } : {}),
    ...(legend.images[0] ? { image: legend.images[0].url } : {}),
    ...(legend.awards.length ? { award: legend.awards } : {}),
    ...(legend.sourceUrl || legend.wikidataId
      ? { sameAs: [legend.sourceUrl, legend.wikidataId && wikidataUrl(legend.wikidataId)].filter(Boolean) }
      : {}),
    url: `${siteUrl()}/legends/${legend.slug}`,
  };

  return (
    <article className="pb-10">
      <ScrollProgress />
      <JsonLd
        data={[
          jsonLd,
          breadcrumbList(siteUrl(), [
            { name: "Legends", path: "/legends" },
            { name: legend.name, path: `/legends/${legend.slug}` },
          ]),
        ]}
      />

      <header className="mx-auto grid max-w-7xl gap-10 px-5 pt-24 sm:px-8 sm:pt-28 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-16">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ParallaxPortrait image={legend.images[0] ?? null} name={legend.name} slug={legend.slug} />
        </div>

        <div className="flex flex-col justify-center gap-7 lg:py-10">
          <Link href="/legends" className="inline-flex w-fit items-center gap-2 text-sm text-muted transition hover:text-fg">
            <ArrowLeft className="size-4" /> All legends
          </Link>
          <div>
            {legend.born && (
              <p className="font-mono text-sm tracking-wider text-lime">{lifespanLabel(legend.born, legend.died)}</p>
            )}
            <h1 className="mt-3 font-display text-[clamp(2.6rem,7vw,5.5rem)] font-bold leading-[0.95] tracking-tight [perspective:600px]">
              <SplitText text={legend.name} />
            </h1>
            {legend.knownFor && (
              <Reveal delay={0.3}>
                <p className="mt-5 text-[clamp(1.2rem,2.6vw,1.6rem)] leading-snug text-fg/85">{legend.knownFor}</p>
              </Reveal>
            )}
          </div>

          <Reveal delay={0.4} className="flex flex-wrap items-center gap-2">
            <FavoriteButton legendId={legend.id} initial={legend.isFavorite} count={legend.favoriteCount} signedIn={Boolean(viewer)} />
            <ShareButton title={legend.name} text={legend.knownFor || `${legend.name} on Tech Legends`} />
            <Button asChild variant="secondary">
              <Link href={`/compare?a=${legend.slug}`} aria-label={`Compare ${legend.name} with another legend`}>
                <Scale /> <span className="hidden sm:inline">Compare</span>
              </Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href={`/degrees?from=${legend.slug}`} aria-label={`Find the chain from ${legend.name} to another legend`}>
                <Route /> <span className="hidden sm:inline">Six degrees</span>
              </Link>
            </Button>
          </Reveal>

          <Stagger className="grid gap-3 sm:grid-cols-2">
            <StaggerItem className="glass rounded-3xl p-5">
              <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted">
                <Cake className="size-4 text-violet" /> Born
              </p>
              <p className="mt-2 font-medium">{formatDate(legend.born)}</p>
            </StaggerItem>
            <StaggerItem className="glass rounded-3xl p-5">
              <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted">
                <Hourglass className="size-4 text-cyan" /> {legend.died ? "Died" : "Age"}
              </p>
              <p className="mt-2 font-medium">
                {legend.died ? formatDate(legend.died) : (age ?? "Unknown")}
                {legend.died && age && <span className="ml-2 text-sm text-muted">({age.replace("Lived ", "")})</span>}
              </p>
            </StaggerItem>
            {legend.POB && (
              <StaggerItem className="glass rounded-3xl p-5 sm:col-span-2">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted">
                  <MapPin className="size-4 text-lime" /> Birthplace
                </p>
                <p className="mt-2 font-medium">{legend.POB}</p>
                {legend.onMap && (
                  <Link href={`/map?focus=${legend.slug}`} className="mt-1 inline-flex text-sm text-muted underline-offset-4 hover:text-fg hover:underline">
                    See it on the map
                  </Link>
                )}
              </StaggerItem>
            )}
            {legend.awards.length > 0 && (
              <StaggerItem className="glass rounded-3xl p-5 sm:col-span-2">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted">
                  <Award className="size-4 text-violet" /> Awards and honours
                </p>
                <ul className="mt-2 space-y-1">
                  {legend.awards.map((award) => (
                    <li key={award}>
                      <Link
                        href={`/legends?q=${encodeURIComponent(award)}`}
                        className="font-medium underline-offset-4 transition hover:text-violet hover:underline"
                      >
                        {award}
                      </Link>
                    </li>
                  ))}
                </ul>
              </StaggerItem>
            )}
          </Stagger>

          {legend.fields.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {legend.fields.map((f) => (
                <Link key={f} href={`/fields/${fieldSlug(f)}`}>
                  <Tag className="transition hover:border-violet/60 hover:text-fg">{f}</Tag>
                </Link>
              ))}
            </div>
          )}

          {collections.length > 0 && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <Library className="size-4 text-lime" /> In
              {collections.map((c, i) => (
                <Link key={c.slug} href={`/collections/${c.slug}`} className="text-fg underline-offset-4 hover:underline">
                  {c.title}
                  {i < collections.length - 1 ? "," : ""}
                </Link>
              ))}
            </p>
          )}
        </div>
      </header>

      <div className="mx-auto mt-16 grid max-w-7xl gap-14 px-5 sm:mt-24 sm:px-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16">
        <div className="min-w-0 space-y-14">
          {legend.quote && (
            <Reveal>
              <figure className="glass relative overflow-hidden rounded-[32px] p-7 sm:p-10">
                <Quote className="absolute -right-4 -top-4 size-32 text-violet/10" aria-hidden />
                <blockquote className="relative font-display text-[clamp(1.4rem,3vw,2.1rem)] font-medium leading-snug">
                  <span className="text-gradient">“</span>
                  {legend.quote}
                  <span className="text-gradient">”</span>
                </blockquote>
                {legend.quoteSource && <figcaption className="mt-4 text-sm text-muted">— {legend.quoteSource}</figcaption>}
              </figure>
            </Reveal>
          )}

          <Reveal>
            <section aria-label="Biography" className="space-y-5 text-[17px] leading-[1.8] text-fg/85">
              {paragraphs.map((p, i) => (
                <p
                  key={i}
                  className={
                    i === 0
                      ? "first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-display first-letter:text-6xl first-letter:font-bold first-letter:leading-[0.8] first-letter:text-violet"
                      : undefined
                  }
                >
                  {citationParts(p, references.length).map((part, j) =>
                    "ref" in part ? (
                      <sup key={j}>
                        <a href={`#source-${part.ref}`} className="font-mono text-xs text-violet no-underline hover:underline" aria-label={`Source ${part.ref}`}>
                          [{part.ref}]
                        </a>
                      </sup>
                    ) : (
                      part.text
                    ),
                  )}
                </p>
              ))}
            </section>
          </Reveal>

          <LegendSources
            legendId={legend.id}
            slug={legend.slug}
            references={references}
            wikidataUrl={legend.wikidataId ? wikidataUrl(legend.wikidataId) : null}
            flags={flags}
            signedIn={Boolean(viewer)}
            loginHref={loginHref}
            canEdit={legend.canModify}
          />

          {milestones.length > 0 && (
            <Reveal>
              <section aria-labelledby="milestones-heading">
                <h2 id="milestones-heading" className="mb-5 flex items-center gap-3 font-display text-2xl font-semibold">
                  <Milestone className="size-6 text-lime" /> Milestones
                </h2>
                <ol className="relative space-y-4 border-l border-line pl-6">
                  {milestones.map((m) => (
                    <li key={m.slug} className="relative">
                      <span className="absolute -left-[31px] top-1.5 size-2.5 rotate-45 bg-lime" aria-hidden />
                      <p className="font-mono text-sm text-lime">{m.year}</p>
                      <Link href={`/milestones/${m.slug}`} className="font-medium underline-offset-4 hover:text-lime hover:underline">
                        {m.title}
                      </Link>
                      <p className="text-sm text-muted">{m.detail}</p>
                    </li>
                  ))}
                </ol>
                <Link href="/timeline" className="mt-4 inline-flex text-sm text-muted underline-offset-4 hover:text-fg hover:underline">
                  See them on the timeline
                </Link>
              </section>
            </Reveal>
          )}

          {legend.images.length > 1 && (
            <Reveal>
              <h2 className="mb-5 font-display text-2xl font-semibold">Gallery</h2>
              <Gallery images={legend.images} name={legend.name} />
            </Reveal>
          )}

          <Reveal>
            <LegendConnections
              legend={{ id: legend.id, slug: legend.slug, name: legend.name }}
              groups={connections.groups}
              removable={connections.removable}
              signedIn={Boolean(viewer)}
              loginHref={loginHref}
            />
          </Reveal>

          <LegendGaps slug={legend.slug} gaps={gaps} canEdit={legend.canModify} />

          <Comments legendId={legend.id} initial={legend.comments} viewer={viewer?.username ?? null} loginHref={loginHref} />
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="glass rounded-[28px] p-5">
            <p className="text-xs uppercase tracking-wider text-muted">Added by</p>
            <div className="mt-3 flex items-center gap-3">
              <Avatar name={legend.author?.username ?? "?"} size={44} />
              <div>
                {legend.author ? (
                  <Link href={`/u/${legend.author.username}`} className="font-medium hover:underline">
                    @{legend.author.username}
                  </Link>
                ) : (
                  <span className="text-muted">Former member</span>
                )}
                <p className="text-xs text-muted">{timeAgo(legend.createdAt)}</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-5 text-sm">
              <Link
                href={`/legends/${legend.slug}/history`}
                className="inline-flex items-center gap-1.5 text-muted transition hover:text-fg"
              >
                <History className="size-4" /> History
                {revisions.applied > 0 && (
                  <span className="font-mono text-xs">
                    · {revisions.applied} {revisions.applied === 1 ? "change" : "changes"}
                  </span>
                )}
              </Link>
              {!legend.canModify && (
                <Link
                  href={viewer ? `/legends/${legend.slug}/suggest` : `/login?next=${encodeURIComponent(`/legends/${legend.slug}/suggest`)}`}
                  className="inline-flex items-center gap-1.5 text-muted transition hover:text-fg"
                >
                  <PencilLine className="size-4" /> Suggest an edit
                </Link>
              )}
              {legend.canModify && revisions.pending > 0 && (
                <Link
                  href={`/legends/${legend.slug}/history`}
                  className="rounded-full bg-violet/15 px-3 py-1 text-xs font-medium text-violet transition hover:bg-violet/25"
                >
                  {revisions.pending} suggested {revisions.pending === 1 ? "edit" : "edits"} to review
                </Link>
              )}
            </div>
            {legend.canModify && (
              <div className="mt-5 border-t border-line pt-5">
                <OwnerActions
                  legendId={legend.id}
                  slug={legend.slug}
                  name={legend.name}
                  isAdmin={viewer?.role === "admin"}
                  featured={legend.featured}
                />
              </div>
            )}
          </div>

          <nav aria-label="Timeline navigation" className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            {prev && (
              <Link href={`/legends/${prev.slug}`} transitionTypes={["nav-back"]} className="glass group rounded-[24px] p-4 transition hover:border-violet/40">
                <span className="flex items-center gap-1.5 text-xs text-muted">
                  <ArrowLeft className="size-3.5 transition group-hover:-translate-x-0.5" /> Earlier
                </span>
                <span className="mt-1.5 block truncate font-medium">{prev.name}</span>
              </Link>
            )}
            {next && (
              <Link
                href={`/legends/${next.slug}`}
                transitionTypes={["nav-forward"]}
                className="glass group col-start-2 rounded-[24px] p-4 text-right transition hover:border-violet/40 lg:col-start-1 lg:text-left"
              >
                <span className="flex items-center justify-end gap-1.5 text-xs text-muted lg:justify-start">
                  Later <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                </span>
                <span className="mt-1.5 block truncate font-medium">{next.name}</span>
              </Link>
            )}
          </nav>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mx-auto mt-24 max-w-7xl px-5 sm:px-8">
          <Reveal>
            <h2 className="mb-8 font-display text-3xl font-bold">
              Kindred <span className="text-gradient">spirits</span>
            </h2>
          </Reveal>
          <Stagger className="grid gap-4 min-[520px]:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {related.map((l) => (
              <StaggerItem key={l.id}>
                <LegendCard legend={l} morph />
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}
    </article>
  );
}
