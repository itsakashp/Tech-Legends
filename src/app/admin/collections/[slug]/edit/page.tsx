import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionEditor } from "@/components/collections/collection-editor";
import { requireUserOrRedirect } from "@/lib/auth/guards";
import { getCollection } from "@/lib/collection-queries";

export const metadata: Metadata = { title: "Edit collection", robots: { index: false } };

export default async function EditCollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUserOrRedirect(`/admin/collections/${slug}/edit`);
  if (user.role !== "admin") notFound();
  const collection = await getCollection(slug);
  if (!collection) notFound();
  return (
    <section className="mx-auto max-w-4xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <h1 className="mb-8 font-display text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-none">
        Edit <span className="text-gradient">{collection.title}</span>
      </h1>
      <CollectionEditor
        defaults={{
          id: collection.id,
          title: collection.title,
          slug: collection.slug,
          description: collection.description,
          items: collection.items.map((i) => ({ slug: i.legend.slug, name: i.legend.name, note: i.note })),
        }}
      />
    </section>
  );
}
