import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LegendForm } from "@/components/legends/legend-form";
import { canModify, requireUserOrRedirect } from "@/lib/auth/guards";
import { getLegendForEdit } from "@/lib/queries";

export const metadata: Metadata = { title: "Suggest an edit", robots: { index: false } };

export default async function SuggestEditPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUserOrRedirect(`/legends/${slug}/suggest`);
  const legend = await getLegendForEdit(slug);
  if (!legend) notFound();
  // People who can edit directly don't need to ask.
  if (canModify(user, legend.authorId)) redirect(`/legends/${legend.slug}/edit`);

  return (
    <section className="mx-auto max-w-6xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <header className="mb-10">
        <Link href={`/legends/${legend.slug}`} className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-fg">
          <ArrowLeft className="size-4" /> Back to {legend.values.name}
        </Link>
        <h1 className="mt-4 font-display text-[clamp(2.2rem,5vw,3.8rem)] font-bold leading-none">
          Suggest an edit to <span className="text-gradient">{legend.values.name}</span>
        </h1>
        <p className="mt-4 max-w-2xl text-muted">
          Fix a fact, improve the biography or add a source. The person who added this legend, or an admin, will review it.
          Every change is kept in the{" "}
          <Link href={`/legends/${legend.slug}/history`} className="text-fg underline-offset-4 hover:underline">
            history
          </Link>
          .
        </p>
      </header>
      <LegendForm id={legend.id} defaults={legend.values} mode="suggest" />
    </section>
  );
}
