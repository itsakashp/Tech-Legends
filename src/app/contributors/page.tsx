import { Crown, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/motion/primitives";
import { BadgeMark } from "@/components/profile/badges";
import { Avatar } from "@/components/ui/avatar";
import { BADGES, SCORE_WEIGHTS } from "@/lib/badges";
import { cn } from "@/lib/cn";
import { getLeaderboard } from "@/lib/contributor-queries";

export const metadata: Metadata = {
  title: "Contributors",
  description: "The people who build Tech Legends: who added the most legends, fixed the most facts and keep the discussions going.",
  alternates: { canonical: "/contributors" },
};

const POINTS: { key: keyof typeof SCORE_WEIGHTS; label: string }[] = [
  { key: "legends", label: "per legend added" },
  { key: "edits", label: "per change that went live" },
  { key: "helpfulReports", label: "per helpful report" },
  { key: "approvedSuggestions", label: "extra per approved suggestion" },
  { key: "connections", label: "per connection added" },
  { key: "comments", label: "per comment" },
  { key: "upvotesReceived", label: "per upvote received" },
];

export default async function ContributorsPage() {
  const board = await getLeaderboard(50);
  return (
    <section className="mx-auto max-w-5xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <Reveal>
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <Users className="size-4" /> Contributors
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
          The people behind the <span className="text-gradient">legends</span>
        </h1>
        <p className="mt-4 max-w-2xl text-muted">
          Every legend, fix and conversation here comes from the community. Points add up from everything you do; badges mark
          the milestones.
        </p>
      </Reveal>

      {board.length === 0 ? (
        <p className="glass mt-10 rounded-[28px] p-6 text-muted">No contributions yet. Add a legend to be the first.</p>
      ) : (
        <ol className="mt-10 space-y-2">
          {board.map((r) => (
            <li key={r.id}>
              <Link
                href={`/u/${r.username}`}
                className={cn(
                  "glass flex items-center gap-3 rounded-3xl p-3 pr-4 transition hover:border-violet/50 sm:gap-4 sm:p-4",
                  r.rank === 1 && "border-lime/40",
                )}
              >
                <span className={cn("w-8 text-center font-display text-lg font-bold tabular-nums", r.rank <= 3 ? "text-lime" : "text-muted")}>
                  {r.rank === 1 ? <Crown className="mx-auto size-5" aria-label="1" /> : r.rank}
                </span>
                <Avatar name={r.username} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">@{r.username}</p>
                  <p className="truncate text-xs text-muted">
                    {[
                      r.stats.legends && `${r.stats.legends} ${r.stats.legends === 1 ? "legend" : "legends"}`,
                      r.stats.edits && `${r.stats.edits} ${r.stats.edits === 1 ? "edit" : "edits"}`,
                      r.stats.comments && `${r.stats.comments} ${r.stats.comments === 1 ? "comment" : "comments"}`,
                      r.stats.connections && `${r.stats.connections} ${r.stats.connections === 1 ? "connection" : "connections"}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="hidden gap-1 sm:flex" aria-label={`${r.badges.length} badges`}>
                  {r.badges.slice(0, 5).map((b) => (
                    <span key={b.id} title={b.label}>
                      <BadgeMark icon={b.icon} size="sm" />
                    </span>
                  ))}
                </div>
                <span className="w-16 text-right font-mono text-sm">
                  <span className="font-semibold text-fg">{r.score}</span> <span className="text-muted">pts</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <div className="glass rounded-[28px] p-5 sm:p-6">
          <h2 className="font-display text-xl font-semibold">How points work</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {POINTS.map((p) => (
              <li key={p.key} className="flex items-baseline gap-3">
                <span className="w-10 text-right font-mono font-semibold text-lime">+{SCORE_WEIGHTS[p.key]}</span>
                <span className="text-muted">{p.label}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="glass rounded-[28px] p-5 sm:p-6">
          <h2 className="font-display text-xl font-semibold">Badges</h2>
          <ul className="mt-4 space-y-3">
            {BADGES.map((b) => (
              <li key={b.id} className="flex items-center gap-3 text-sm">
                <BadgeMark icon={b.icon} size="sm" />
                <span>
                  <span className="font-medium">{b.label}</span> <span className="text-muted">· {b.description}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
