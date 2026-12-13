import { Heart, MapPin, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ViewTransition, type ReactElement } from "react";
import { TiltCard } from "@/components/motion/primitives";
import { cn } from "@/lib/cn";
import { initials, lifespanLabel } from "@/lib/format";
import { portrait } from "@/lib/images/url";
import type { LegendCardData } from "@/lib/types";

export function PortraitFallback({ name, className }: { name: string; className?: string }) {
  return (
    <div className={cn("dot-grid relative grid size-full place-items-center bg-surface-2", className)}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,var(--glow),transparent_60%)]" />
      <span className="text-gradient relative font-display text-6xl font-bold">{initials(name)}</span>
    </div>
  );
}

/** Bio excerpt around a search match, with the matched words highlighted. */
export function SearchSnippet({ snippet, className }: { snippet: NonNullable<LegendCardData["snippet"]>; className?: string }) {
  return (
    <p className={cn("text-sm leading-relaxed text-muted", className)}>
      {snippet.before}
      <mark className="rounded bg-lime/25 px-0.5 text-fg">{snippet.match}</mark>
      {snippet.after}
    </p>
  );
}

/** Transition type set by legend card links, so only opening a legend (not filtering a list) flies the portrait. */
const OPEN_LEGEND = "open-legend";

/**
 * Names a legend's portrait so it flies into the legend page hero when its card is clicked. Only use
 * where each legend appears once on the page: two elements with the same name cancel the transition.
 */
export function PortraitMorph({ slug, enabled = true, children }: { slug: string; enabled?: boolean; children: ReactElement }) {
  if (!enabled) return children;
  return (
    <ViewTransition name={`legend-${slug}`} share={{ [OPEN_LEGEND]: "morph", default: "none" }} default="none">
      {children}
    </ViewTransition>
  );
}

export function LegendCard({
  legend,
  priority,
  morph,
  className,
}: {
  legend: LegendCardData;
  priority?: boolean;
  /** Let the portrait fly into the legend page (see PortraitMorph). */
  morph?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={`/legends/${legend.slug}`}
      transitionTypes={morph ? [OPEN_LEGEND] : undefined}
      className={cn("group block rounded-[28px]", className)}
    >
      <TiltCard className="h-full rounded-[28px]">
        <article className="glass relative h-full overflow-hidden rounded-[28px] transition-[border-color,box-shadow] duration-300 group-hover:border-violet/40 group-hover:shadow-[0_30px_60px_-30px_var(--glow)]">
          <PortraitMorph slug={legend.slug} enabled={morph}>
            <div className="relative aspect-[4/5] overflow-hidden">
              {legend.image ? (
                <Image
                  src={portrait(legend.image)}
                  alt={legend.name}
                  fill
                  priority={priority}
                  sizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, (min-width: 520px) 50vw, 100vw"
                  className="skeleton object-cover grayscale-[55%] transition-[transform,filter] duration-700 ease-out group-hover:scale-[1.06] group-hover:grayscale-0"
                />
              ) : (
                <PortraitFallback name={legend.name} />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
              <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
                {legend.born && (
                  <span className="rounded-full bg-black/45 px-2.5 py-1 font-mono text-[11px] text-white/90 backdrop-blur">
                    {lifespanLabel(legend.born, legend.died)}
                  </span>
                )}
                {legend.favoriteCount > 0 && (
                  <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] text-white/90 backdrop-blur">
                    <Heart className="size-3 fill-current text-pink-400" /> {legend.favoriteCount}
                  </span>
                )}
              </div>
              <div className="absolute inset-x-0 bottom-0 p-5 text-white [transform:translateZ(40px)]">
                <h3 className="font-display text-2xl font-semibold leading-tight">{legend.name}</h3>
                {legend.knownFor && <p className="mt-1.5 line-clamp-2 text-sm text-white/75">{legend.knownFor}</p>}
              </div>
            </div>
          </PortraitMorph>
          {legend.snippet && <SearchSnippet snippet={legend.snippet} className="line-clamp-3 px-5 pt-4" />}
          <div className="flex items-center gap-3 px-5 py-3.5 text-xs text-muted">
            {legend.POB && (
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <MapPin className="size-3.5 shrink-0" />
                <span className="truncate">{legend.POB}</span>
              </span>
            )}
            <span className="ml-auto inline-flex shrink-0 items-center gap-1.5">
              <MessageCircle className="size-3.5" /> {legend.commentCount}
            </span>
          </div>
        </article>
      </TiltCard>
    </Link>
  );
}

export function LegendRow({ legend, morph }: { legend: LegendCardData; morph?: boolean }) {
  return (
    <Link
      href={`/legends/${legend.slug}`}
      transitionTypes={morph ? [OPEN_LEGEND] : undefined}
      className="glass group flex items-center gap-4 rounded-3xl p-3 pr-5 transition hover:border-violet/40 sm:gap-5"
    >
      <PortraitMorph slug={legend.slug} enabled={morph}>
        <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl sm:size-24">
          {legend.image ? (
            <Image
              src={portrait(legend.image, "1:1")}
              alt={legend.name}
              fill
              sizes="96px"
              className="skeleton object-cover grayscale-[40%] transition duration-500 group-hover:scale-105 group-hover:grayscale-0"
            />
          ) : (
            <PortraitFallback name={legend.name} className="[&_span]:text-2xl" />
          )}
        </div>
      </PortraitMorph>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-3">
          <h3 className="truncate font-display text-lg font-semibold">{legend.name}</h3>
          <span className="shrink-0 font-mono text-xs text-muted">{lifespanLabel(legend.born, legend.died)}</span>
        </div>
        {legend.snippet ? (
          <SearchSnippet snippet={legend.snippet} className="mt-1 line-clamp-2" />
        ) : (
          <p className="mt-1 line-clamp-2 text-sm text-muted">{legend.knownFor || legend.excerpt}</p>
        )}
      </div>
      <div className="hidden shrink-0 items-center gap-4 text-xs text-muted sm:flex">
        <span className="inline-flex items-center gap-1.5">
          <Heart className="size-3.5" /> {legend.favoriteCount}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MessageCircle className="size-3.5" /> {legend.commentCount}
        </span>
      </div>
    </Link>
  );
}
