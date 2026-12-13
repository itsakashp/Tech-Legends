"use client";

import { MapPin, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { PortraitFallback } from "@/components/legends/legend-card";
import { ERA_COLORS } from "@/components/timeline/timeline";
import { clusterPoints } from "@/lib/birthplaces";
import { cn } from "@/lib/cn";
import { portrait } from "@/lib/images/url";
import type { BirthPoint } from "@/lib/map-queries";
import type { ViewBox } from "@/lib/world-map";

/** Markers closer than this many screen pixels share one marker. */
const MERGE_PX = 16;

type Region = { id: string; label: string; box: ViewBox };
type Props = {
  width: number;
  height: number;
  outline: { land: string; sphere: string };
  regions: Region[];
  points: BirthPoint[];
  focus?: string;
};

export function BirthMap({ width, height, outline, regions, points, focus }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(width);
  const [regionId, setRegionId] = useState(regions[0]!.id);
  const { box } = regions.find((r) => r.id === regionId) ?? regions[0]!;
  const [active, setActive] = useState<string | null>(focus && points.some((p) => p.slug === focus) ? focus : null);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setShown(entry!.contentRect.width || width));
    observer.observe(el);
    return () => observer.disconnect();
  }, [width]);

  // Merge by on-screen distance, so a phone (or the whole world) shows fewer, larger groups.
  const clusters = useMemo(() => {
    const inView = points.filter((p) => p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h);
    return clusterPoints(inView, (MERGE_PX * box.w) / shown);
  }, [points, box, shown]);
  const current = clusters.find((c) => c.items.some((i) => i.slug === active));

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Zoom to a region">
        {regions.map((r) => (
          <button
            key={r.id}
            type="button"
            aria-pressed={r.id === regionId}
            onClick={() => setRegionId(r.id)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm transition",
              r.id === regionId ? "border-lime/60 bg-lime/10 text-fg" : "border-line text-muted hover:text-fg",
            )}
          >
            {r.label}
          </button>
        ))}
      </div>
      <div ref={frame} className="relative overflow-hidden rounded-2xl" style={{ aspectRatio: `${width} / ${height}` }}>
        <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} className="absolute inset-0 size-full" aria-hidden>
          <path d={outline.sphere} className="fill-surface/50 stroke-line" strokeWidth={1} />
          <path d={outline.land} className="fill-surface-2 stroke-line" strokeWidth={(0.6 * box.w) / width} />
        </svg>
        {clusters.map((c, i) => {
          const lead = c.items[0]!;
          const isActive = c === current;
          const label =
            c.items.length === 1 ? `${lead.name}, born in ${lead.place}` : `${c.items.length} legends: ${c.items.map((i) => i.name).join(", ")}`;
          return (
            <button
              key={c.items.map((i) => i.slug).join()}
              type="button"
              aria-label={label}
              aria-pressed={isActive}
              title={c.items.map((i) => i.name).join(", ")}
              onClick={() => setActive(lead.slug)}
              onMouseEnter={() => setActive(lead.slug)}
              onFocus={() => setActive(lead.slug)}
              className="group absolute grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center outline-none"
              style={{ left: `${((c.x - box.x) / box.w) * 100}%`, top: `${((c.y - box.y) / box.h) * 100}%` }}
            >
              {isActive && <span aria-hidden className="absolute inset-0 m-auto size-5 animate-pin-pulse rounded-full border-2 border-lime" />}
              <span
                className={cn(
                  "grid animate-pin-in place-items-center rounded-full border border-bg font-mono text-[10px] font-bold text-bg shadow-[0_0_12px_rgba(0,0,0,0.5)] transition group-hover:scale-125 group-focus-visible:ring-2 group-focus-visible:ring-lime",
                  c.items.length > 1 ? "size-5 bg-violet" : "size-3",
                  isActive && "scale-125 ring-2 ring-lime",
                )}
                // Pins pop in one after another, quickly enough not to hold anyone up.
                style={{ animationDelay: `${Math.min(i * 10, 600)}ms`, ...(c.items.length > 1 ? {} : { background: ERA_COLORS[lead.era] }) }}
              >
                {c.items.length > 1 ? c.items.length : null}
              </span>
            </button>
          );
        })}
      </div>

      <div aria-live="polite" className="mt-4 min-h-24">
        {current ? (
          <div key={current.items[0]!.slug} className="glass animate-rise-in rounded-3xl p-4">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-muted">
                <MapPin className="size-4 text-lime" /> {current.items.length === 1 ? "Born here" : `${current.items.length} born around here`}
              </p>
              <button type="button" onClick={() => setActive(null)} className="rounded-full p-1 text-muted hover:text-fg" aria-label="Close">
                <X className="size-4" />
              </button>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {current.items.map((p) => (
                <li key={p.slug}>
                  <Link href={`/legends/${p.slug}`} className="flex items-center gap-3 rounded-2xl p-1.5 transition hover:bg-surface-2">
                    <span className="relative size-10 shrink-0 overflow-hidden rounded-xl bg-surface-2">
                      {p.image ? (
                        <Image src={portrait(p.image, "1:1")} alt="" fill sizes="40px" className="object-cover" />
                      ) : (
                        <PortraitFallback name={p.name} className="[&_span]:text-sm" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{p.name}</span>
                      <span className="block truncate text-sm text-muted">{p.place}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="pt-4 text-center text-sm text-muted">Tap or hover over a dot to see who was born there.</p>
        )}
      </div>
    </div>
  );
}
