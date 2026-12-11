/** Badges and contribution scores, computed from what members have done on the site. */

export type ContributorStats = {
  legends: number;
  /** Changes to legends that went live: direct edits, approved suggestions and reverts. */
  edits: number;
  approvedSuggestions: number;
  /** Reports on comments that an admin then removed. */
  helpfulReports: number;
  comments: number;
  upvotesReceived: number;
  connections: number;
  /** Live changes that filled in a fact that was empty, such as a missing quote or source. */
  gapsFilled: number;
};

export const EMPTY_STATS: ContributorStats = {
  legends: 0,
  edits: 0,
  approvedSuggestions: 0,
  helpfulReports: 0,
  comments: 0,
  upvotesReceived: 0,
  connections: 0,
  gapsFilled: 0,
};

export const BADGES = [
  { id: "first-legend", label: "First legend", description: "Added a legend to the site", stat: "legends", goal: 1, icon: "sparkles" },
  { id: "legend-maker", label: "Legend maker", description: "Added five legends", stat: "legends", goal: 5, icon: "trophy" },
  { id: "editor", label: "Ten edits", description: "Made ten changes that went live", stat: "edits", goal: 10, icon: "pencil" },
  { id: "fact-checker", label: "Fact checker", description: "Had a suggested edit approved", stat: "approvedSuggestions", goal: 1, icon: "check" },
  { id: "guardian", label: "Helpful report", description: "Reported a comment that moderators removed", stat: "helpfulReports", goal: 1, icon: "shield" },
  { id: "gap-filler", label: "Gap filler", description: "Filled in three missing facts", stat: "gapsFilled", goal: 3, icon: "puzzle" },
  { id: "connector", label: "Connector", description: "Linked five pairs of legends", stat: "connections", goal: 5, icon: "waypoints" },
  { id: "conversationalist", label: "Conversation starter", description: "Posted ten comments", stat: "comments", goal: 10, icon: "message" },
  { id: "crowd-favourite", label: "Crowd favourite", description: "Received ten upvotes on comments", stat: "upvotesReceived", goal: 10, icon: "upvote" },
] as const satisfies readonly {
  id: string;
  label: string;
  description: string;
  stat: keyof ContributorStats;
  goal: number;
  icon: string;
}[];

export type BadgeId = (typeof BADGES)[number]["id"];
export type BadgeIcon = (typeof BADGES)[number]["icon"];
export type BadgeProgress = (typeof BADGES)[number] & { earned: boolean; current: number };

/** Every badge with whether it's earned and how close the member is. */
export function badgesFor(stats: ContributorStats): BadgeProgress[] {
  return BADGES.map((b) => ({ ...b, current: Math.min(stats[b.stat], b.goal), earned: stats[b.stat] >= b.goal }));
}

/** Points for the leaderboard. Adding legends counts most; every kind of help counts. */
export const SCORE_WEIGHTS: Record<keyof ContributorStats, number> = {
  legends: 10,
  edits: 3,
  approvedSuggestions: 2,
  helpfulReports: 3,
  connections: 2,
  gapsFilled: 2,
  comments: 1,
  upvotesReceived: 1,
};

export function contributionScore(stats: ContributorStats): number {
  return (Object.keys(SCORE_WEIGHTS) as (keyof ContributorStats)[]).reduce((sum, k) => sum + stats[k] * SCORE_WEIGHTS[k], 0);
}

/** Sorts by score, then by legends added, then by name, and assigns shared ranks for ties. */
export function rankContributors<T extends { username: string; stats: ContributorStats }>(rows: T[]) {
  const scored = rows
    .map((r) => ({ ...r, score: contributionScore(r.stats) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || b.stats.legends - a.stats.legends || a.username.localeCompare(b.username));
  let rank = 0;
  return scored.map((r, i) => {
    if (i === 0 || r.score !== scored[i - 1]!.score) rank = i + 1;
    return { ...r, rank };
  });
}
