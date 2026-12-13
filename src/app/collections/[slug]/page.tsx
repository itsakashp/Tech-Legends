import { ArrowLeft, Library, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { ShareButton } from "@/components/legends/legend-actions";
import { LegendCard } from "@/components/legends/legend-card";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { getCollection } from "@/lib/collection-queries";
import { siteUrl } from "@/lib/env";
import { breadcrumbList, itemList } from "@/lib/structured-data";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const collection = await getCollection((await params).slug);
  if (!collection) return { title: "Collection not found" };
  const names = collection.items.slice(0, 6).map((i) => i.legend.name).join(", ");
  return {
    title: collection.title,
    description: collection.description || `${collection.items.length} tech legends, including ${names}.`,
    alternates: { canonical: `/collections/${collection.slug}` },
  };
}

export default async function CollectionPage({ params }: Props) {
  const [collection, user] = await Promise.all([params.then((p) => getCollection(p.slug)), getCurrentUser()]);
  if (!collection) notFound();
  const url = `${siteUrl()}/collections/${collection.slug}`;
  const jsonLd = [
    itemList(siteUrl(), {
      name: collection.title,
      description: collection.description,
      path: `/collections/${collection.slug}`,
      items: collection.items.map((item) => ({ name: item.legend.name, path: `/legends/${item.legend.slug}` })),
    }),
    breadcrumbList(siteUrl(), [
      { name: "Collections", path: "/collections" },
      { name: collection.title, path: `/collections/${collection.slug}` },
    ]),
  ];

  return (
    <section className="mx-auto max-w-7xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <JsonLd data={jsonLd} />
      <Link href="/collections" className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-fg">
        <ArrowLeft className="size-4" /> All collections
      </Link>
      <Reveal className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
            <Library className="size-4" /> {collection.items.length} legends
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">{collection.title}</h1>
          {collection.description && <p className="mt-4 max-w-2xl text-lg text-muted">{collection.description}</p>}
        </div>
        <div className="flex gap-2">
          {user?.role === "admin" && (
            <Button asChild variant="ghost">
              <Link href={`/admin/collections/${collection.slug}/edit`}>
                <Pencil /> Edit
              </Link>
            </Button>
          )}
          <ShareButton title={collection.title} text={`${collection.title} on Tech Legends`} url={url} />
        </div>
      </Reveal>

      <Stagger className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {collection.items.map((item, i) => (
          <StaggerItem key={item.legend.id} className="flex flex-col gap-2">
            <p className="flex items-baseline gap-2 px-1 text-sm">
              <span className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
              {item.note && <span className="text-fg/80">{item.note}</span>}
            </p>
            <LegendCard legend={item.legend} priority={i < 4} morph />
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}
