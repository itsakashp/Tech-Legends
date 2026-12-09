import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { requireUserOrRedirect } from "@/lib/auth/guards";
import { listCollections } from "@/lib/collection-queries";

export const metadata: Metadata = { title: "Manage collections", robots: { index: false } };

export default async function AdminCollectionsPage() {
  const user = await requireUserOrRedirect("/admin/collections");
  if (user.role !== "admin") notFound();
  const collections = await listCollections();
  return (
    <section className="mx-auto max-w-4xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-lime">Admin</p>
          <h1 className="mt-3 font-display text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-none">
            Manage <span className="text-gradient">collections</span>
          </h1>
        </div>
        <Button asChild>
          <Link href="/admin/collections/new">
            <Plus /> New collection
          </Link>
        </Button>
      </header>
      <ul className="space-y-2">
        {collections.map((c) => (
          <li key={c.slug} className="glass flex items-center justify-between gap-4 rounded-3xl p-4">
            <div className="min-w-0">
              <Link href={`/collections/${c.slug}`} className="font-medium hover:underline">
                {c.title}
              </Link>
              <p className="text-sm text-muted">
                {c.count} legends · /collections/{c.slug}
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={`/admin/collections/${c.slug}/edit`}>Edit</Link>
            </Button>
          </li>
        ))}
        {collections.length === 0 && <li className="glass rounded-3xl p-6 text-muted">No collections yet.</li>}
      </ul>
    </section>
  );
}
