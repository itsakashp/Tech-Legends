import { ArrowLeft, History, PencilLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RevisionList } from "@/components/history/revision-list";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { getLegendHistory } from "@/lib/revision-queries";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ suggested?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const history = await getLegendHistory((await params).slug, null);
  return { title: history ? `History of ${history.legend.name}` : "History", robots: { index: false } };
}

export default async function LegendHistoryPage({ params, searchParams }: Props) {
  const [{ slug }, { suggested }] = await Promise.all([params, searchParams]);
  const viewer = await getCurrentUser();
  const history = await getLegendHistory(slug, viewer);
  if (!history) notFound();
  const { legend, items, canModify } = history;
  const pending = items.filter((i) => i.status === "pending").length;

  return (
    <section className="mx-auto max-w-4xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <Link href={`/legends/${legend.slug}`} className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-fg">
        <ArrowLeft className="size-4" /> Back to {legend.name}
      </Link>
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
            <History className="size-4" /> Edit history
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-none">{legend.name}</h1>
        </div>
        {viewer && !canModify && (
          <Button asChild variant="secondary">
            <Link href={`/legends/${legend.slug}/suggest`}>
              <PencilLine /> Suggest an edit
            </Link>
          </Button>
        )}
      </div>

      {suggested && (
        <p role="status" className="mt-8 rounded-2xl border border-lime/40 bg-lime/10 px-4 py-3 text-sm">
          Thanks! Your suggestion is waiting for review. You can withdraw it below until then.
        </p>
      )}
      {canModify && pending > 0 && (
        <p className="mt-8 rounded-2xl border border-violet/40 bg-violet/10 px-4 py-3 text-sm">
          {pending} suggested {pending === 1 ? "edit is" : "edits are"} waiting for your review.
        </p>
      )}

      <div className="mt-10">
        {items.length > 0 ? (
          <RevisionList items={items} />
        ) : (
          <p className="glass rounded-[28px] p-6 text-muted">
            No recorded changes yet. Edits made from now on will appear here.
          </p>
        )}
      </div>
    </section>
  );
}
