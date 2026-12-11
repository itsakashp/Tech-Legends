import "server-only";
import type { PipelineStage, Types } from "mongoose";
import { cache } from "react";
import { EMPTY_STATS, badgesFor, contributionScore, rankContributors, type ContributorStats } from "@/lib/badges";
import { dbConnect } from "@/lib/db";
import { filledGap } from "@/lib/help-wanted";
import { CitationFlag } from "@/models/CitationFlag";
import { Comment } from "@/models/Comment";
import { Connection } from "@/models/Connection";
import { Legend } from "@/models/Legend";
import { Report } from "@/models/Report";
import { Revision } from "@/models/Revision";
import { User } from "@/models/User";

type Count = { _id: Types.ObjectId | null; n: number; upvotes?: number };

const countBy = (field: string, match: Record<string, unknown> = {}, extra: Record<string, unknown> = {}): PipelineStage[] => [
  { $match: { ...match, [field]: { $ne: null } } },
  { $group: { _id: `$${field}`, n: { $sum: 1 }, ...extra } },
];

/** Every member's contribution counts, keyed by user id. */
const allStats = cache(async (): Promise<Map<string, ContributorStats>> => {
  await dbConnect();
  const [legends, edits, approved, reports, comments, connections, changes, citations] = await Promise.all([
    Legend.aggregate<Count>(countBy("author")),
    Revision.aggregate<Count>(countBy("author", { status: "applied", kind: { $in: ["edit", "suggestion", "revert"] } })),
    Revision.aggregate<Count>(countBy("author", { status: "applied", kind: "suggestion" })),
    // Only reports an admin acted on count; ones closed because the author deleted the comment don't.
    Report.aggregate<Count>(countBy("reporter", { status: "resolved", resolvedBy: { $exists: true } })),
    Comment.aggregate<Count>(countBy("author", {}, { upvotes: { $sum: { $ifNull: ["$upvotes", 0] } } })),
    Connection.aggregate<Count>(countBy("author")),
    Revision.find({ status: "applied", kind: { $in: ["edit", "suggestion"] }, author: { $ne: null } })
      .select("author before after")
      .lean<{ author: Types.ObjectId; before?: Record<string, unknown>; after?: Record<string, unknown> }[]>(),
    // "Citation needed" flags an admin marked as sourced count as helpful reports too.
    CitationFlag.aggregate<Count>(countBy("reporter", { status: "resolved", resolvedBy: { $exists: true } })),
  ]);
  const stats = new Map<string, ContributorStats>();
  const add = (rows: Count[], key: keyof ContributorStats, value: (r: Count) => number = (r) => r.n) => {
    for (const r of rows) {
      if (!r._id) continue;
      const id = String(r._id);
      const s = stats.get(id) ?? { ...EMPTY_STATS };
      s[key] += value(r);
      stats.set(id, s);
    }
  };
  add(legends, "legends");
  add(edits, "edits");
  add(approved, "approvedSuggestions");
  add(reports, "helpfulReports");
  add(citations, "helpfulReports");
  add(comments, "comments");
  add(comments, "upvotesReceived", (r) => r.upvotes ?? 0);
  add(connections, "connections");
  for (const c of changes) {
    if (!filledGap(c.before, c.after)) continue;
    const s = stats.get(String(c.author)) ?? { ...EMPTY_STATS };
    s.gapsFilled += 1;
    stats.set(String(c.author), s);
  }
  return stats;
});

const ranking = cache(async () => {
  const stats = await allStats();
  const users = await User.find({ _id: { $in: [...stats.keys()] } })
    .select("username")
    .lean<{ _id: Types.ObjectId; username: string }[]>();
  return rankContributors(users.map((u) => ({ id: String(u._id), username: u.username, stats: stats.get(String(u._id))! })));
});

/** The top contributors with their badges. */
export async function getLeaderboard(limit = 50) {
  return (await ranking()).slice(0, limit).map((r) => ({ ...r, badges: badgesFor(r.stats).filter((b) => b.earned) }));
}

/** One member's contributions, badges and leaderboard rank (null rank if they haven't scored yet). */
export async function getContributions(userId: string) {
  const [stats, ranked] = await Promise.all([allStats(), ranking()]);
  const mine = stats.get(userId) ?? { ...EMPTY_STATS };
  return {
    stats: mine,
    score: contributionScore(mine),
    rank: ranked.find((r) => r.id === userId)?.rank ?? null,
    of: ranked.length,
    badges: badgesFor(mine),
  };
}
