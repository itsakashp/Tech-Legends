import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LegendForm } from "@/components/legends/legend-form";
import { canModify, requireUserOrRedirect } from "@/lib/auth/guards";
import { getLegendForEdit } from "@/lib/queries";

export const metadata: Metadata = { title: "Edit legend", robots: { index: false } };

export default async function EditLegendPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUserOrRedirect(`/legends/${slug}/edit`);
  const legend = await getLegendForEdit(slug);
  if (!legend) notFound();
  if (!canModify(user, legend.authorId)) redirect(`/legends/${legend.slug}`);

  return (
    <section className="mx-auto max-w-6xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <header className="mb-10">
        <Link href={`/legends/${legend.slug}`} className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-fg">
          <ArrowLeft className="size-4" /> Back to {legend.values.name}
        </Link>
        <h1 className="mt-4 font-display text-[clamp(2.2rem,5vw,3.8rem)] font-bold leading-none">
          Edit <span className="text-gradient">{legend.values.name}</span>
        </h1>
      </header>
      <LegendForm id={legend.id} defaults={legend.values} isAdmin={user.role === "admin"} />
    </section>
  );
}
