import { Library } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CollectionCard } from "@/components/collections/collection-card";
import { JsonLd } from "@/components/json-ld";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { listCollections } from "@/lib/collection-queries";
import { siteUrl } from "@/lib/env";
import { itemList } from "@/lib/structured-data";

export const metadata: Metadata = {
  title: "Collections",
  description: "Curated lists of tech legends: women in computing, Turing Award winners, the builders of the internet and more.",
  alternates: { canonical: "/collections" },
};

export default async function CollectionsPage() {
  const [collections, user] = await Promise.all([listCollections(), getCurrentUser()]);
  return (
    <section className="mx-auto max-w-7xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <JsonLd
        data={itemList(siteUrl(), {
          name: "Collections",
          path: "/collections",
          items: collections.map((c) => ({ name: c.title, path: `/collections/${c.slug}` })),
        })}
      />
      <Reveal className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
            <Library className="size-4" /> Collections
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
            Curated <span className="text-gradient">lists</span>
          </h1>
          <p className="mt-4 max-w-2xl text-muted">Hand-picked groups of legends to explore, share and learn from.</p>
        </div>
        {user?.role === "admin" && (
          <Button asChild variant="secondary">
            <Link href="/admin/collections">Manage collections</Link>
          </Button>
        )}
      </Reveal>
      {collections.length > 0 ? (
        <Stagger className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((c) => (
            <StaggerItem key={c.slug}>
              <CollectionCard collection={c} />
            </StaggerItem>
          ))}
        </Stagger>
      ) : (
        <p className="glass mt-12 rounded-[28px] p-6 text-muted">No collections yet.</p>
      )}
    </section>
  );
}
