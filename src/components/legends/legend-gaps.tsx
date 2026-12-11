import { ArrowUpRight, HandHelping } from "lucide-react";
import Link from "next/link";
import { fixHref, GAPS, type GapId } from "@/lib/help-wanted";

/** "Help improve this page": what's missing from a legend, with a link to fill each gap. */
export function LegendGaps({ slug, gaps, canEdit }: { slug: string; gaps: GapId[]; canEdit: boolean }) {
  if (gaps.length === 0) return null;
  return (
    <section aria-labelledby="gaps-heading" className="rounded-[28px] border border-dashed border-line p-5 sm:p-6">
      <h2 id="gaps-heading" className="flex items-center gap-2 font-display text-lg font-semibold">
        <HandHelping className="size-5 text-lime" /> Help improve this page
      </h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {gaps.map((id) => {
          const gap = GAPS.find((g) => g.id === id)!;
          return (
            <li key={id}>
              <Link
                href={fixHref(id, slug, canEdit)}
                className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm text-muted transition hover:border-violet/60 hover:text-fg"
              >
                {gap.need} <ArrowUpRight className="size-3.5" />
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-muted">
        <Link href="/help-wanted" className="underline-offset-4 hover:text-fg hover:underline">
          See every legend that needs help
        </Link>
      </p>
    </section>
  );
}
