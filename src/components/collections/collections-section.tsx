import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import type { CollectionSummary } from "@/lib/collection-queries";
import { CollectionCard } from "./collection-card";

/** Home page row of curated collections. */
export function CollectionsSection({ collections }: { collections: CollectionSummary[] }) {
  return (
    <section className="mx-auto max-w-7xl px-5 sm:px-8">
      <Reveal className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-lime">Collections</p>
          <h2 className="mt-2 font-display text-[clamp(2rem,4vw,3rem)] font-bold leading-none">Curated lists</h2>
        </div>
        <Link href="/collections" className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-fg">
          All collections <ArrowRight className="size-4" />
        </Link>
      </Reveal>
      <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {collections.slice(0, 3).map((c) => (
          <StaggerItem key={c.slug}>
            <CollectionCard collection={c} />
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}
