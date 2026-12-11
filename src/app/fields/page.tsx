import { ArrowUpRight, Layers } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { siteUrl } from "@/lib/env";
import { getFieldSummaries } from "@/lib/field-queries";
import { portrait } from "@/lib/images/url";
import { itemList } from "@/lib/structured-data";

export const metadata: Metadata = {
  title: "Fields",
  description: "Browse the pioneers of computing by field: artificial intelligence, programming languages, cryptography, hardware, the web and more.",
  alternates: { canonical: "/fields" },
};

export default async function FieldsPage() {
  const fields = await getFieldSummaries();

  return (
    <section className="mx-auto max-w-7xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <JsonLd
        data={itemList(siteUrl(), {
          name: "Fields",
          path: "/fields",
          items: fields.map((f) => ({ name: f.field, path: `/fields/${f.slug}` })),
        })}
      />
      <Reveal>
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <Layers className="size-4" /> Fields
        </p>
        <h1 className="mt-3 max-w-4xl font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
          Who built <span className="text-gradient">what</span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted">
          Computing grew out of many disciplines. Pick one to meet its legends, the milestones they reached and the fields
          they crossed into.
        </p>
      </Reveal>

      <Stagger className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((f) => (
          <StaggerItem key={f.slug}>
            <Link
              href={`/fields/${f.slug}`}
              className="glass group flex h-full flex-col rounded-[28px] p-6 transition hover:border-violet/50"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex -space-x-3">
                  {f.covers.slice(0, 3).map((src) => (
                    <span key={src} className="relative size-11 overflow-hidden rounded-full border-2 border-bg bg-surface-2">
                      <Image src={portrait(src, "1:1")} alt="" fill sizes="44px" className="object-cover" />
                    </span>
                  ))}
                  {f.covers.length === 0 && (
                    <span className="grid size-11 place-items-center rounded-full border border-line text-muted">
                      <Layers className="size-4" />
                    </span>
                  )}
                </div>
                <ArrowUpRight className="size-5 text-muted transition group-hover:text-fg" />
              </div>
              <h2 className="mt-5 font-display text-xl font-semibold leading-tight">{f.field}</h2>
              <p className="mt-1 font-mono text-xs uppercase tracking-[0.2em] text-lime">
                {f.count === 1 ? "1 legend" : `${f.count} legends`}
              </p>
              <p className="mt-3 line-clamp-3 text-sm text-muted">{f.blurb}</p>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}
