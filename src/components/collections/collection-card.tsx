import { ArrowUpRight, Library } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { CollectionSummary } from "@/lib/collection-queries";
import { portrait } from "@/lib/images/url";

/** A collection as a card: a 2×2 portrait collage, title, size and description. */
export function CollectionCard({ collection }: { collection: CollectionSummary }) {
  return (
    <Link
      href={`/collections/${collection.slug}`}
      className="glass group flex h-full flex-col overflow-hidden rounded-[28px] transition hover:border-violet/50"
    >
      <div className="grid aspect-[2/1] grid-cols-4 gap-px overflow-hidden bg-line">
        {Array.from({ length: 4 }, (_, i) => {
          const src = collection.covers[i];
          return (
            <div key={i} className="relative bg-surface-2">
              {src ? (
                <Image
                  src={portrait(src, "1:2")}
                  alt=""
                  fill
                  sizes="120px"
                  className="object-cover grayscale transition duration-500 group-hover:grayscale-0"
                />
              ) : (
                <Library className="absolute inset-0 m-auto size-5 text-muted" />
              )}
            </div>
          );
        })}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-lime">{collection.count} legends</p>
        <h3 className="mt-2 flex items-start justify-between gap-3 font-display text-xl font-semibold leading-tight">
          {collection.title}
          <ArrowUpRight className="size-5 shrink-0 text-muted transition group-hover:text-fg" />
        </h3>
        {collection.description && <p className="mt-2 line-clamp-2 text-sm text-muted">{collection.description}</p>}
      </div>
    </Link>
  );
}
