import { ArrowUpRight, Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUserOrRedirect } from "@/lib/auth/guards";
import { timeAgo } from "@/lib/format";
import { getPendingSuggestions } from "@/lib/revision-queries";

export const metadata: Metadata = { title: "Suggested edits", robots: { index: false } };

export default async function SuggestionsQueuePage() {
  const user = await requireUserOrRedirect("/admin/suggestions");
  if (user.role !== "admin") notFound();
  const queue = await getPendingSuggestions();
  return (
    <section className="mx-auto max-w-4xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <header className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-lime">Admin</p>
        <h1 className="mt-3 font-display text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-none">
          Suggested <span className="text-gradient">edits</span>
        </h1>
        <p className="mt-4 max-w-2xl text-muted">
          Every pending suggestion across the site, oldest first. Authors can review suggestions on their own legends too.
        </p>
      </header>
      {queue.length === 0 ? (
        <p className="glass flex items-center gap-3 rounded-[28px] p-6 text-muted">
          <Check className="size-5 text-lime" /> Nothing waiting. Every suggestion has been reviewed.
        </p>
      ) : (
        <ul className="space-y-3">
          {queue.map((s) => (
            <li key={s.id}>
              <Link
                href={`/legends/${s.legend.slug}/history`}
                className="glass flex items-start justify-between gap-4 rounded-3xl p-5 transition hover:border-violet/50"
              >
                <div className="min-w-0">
                  <p className="font-medium">{s.legend.name}</p>
                  <p className="mt-1 text-sm">{s.summary}</p>
                  <p className="mt-2 text-xs text-muted">
                    {s.fields.join(", ")} · by {s.author ? `@${s.author}` : "a former member"} · {timeAgo(s.createdAt)}
                  </p>
                </div>
                <ArrowUpRight className="size-5 shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
