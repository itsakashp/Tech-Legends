import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionEditor } from "@/components/collections/collection-editor";
import { requireUserOrRedirect } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "New collection", robots: { index: false } };

export default async function NewCollectionPage() {
  const user = await requireUserOrRedirect("/admin/collections/new");
  if (user.role !== "admin") notFound();
  return (
    <section className="mx-auto max-w-4xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <h1 className="mb-8 font-display text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-none">
        New <span className="text-gradient">collection</span>
      </h1>
      <CollectionEditor defaults={{ title: "", slug: "", description: "", items: [] }} />
    </section>
  );
}
