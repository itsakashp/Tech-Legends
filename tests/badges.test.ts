import { describe, expect, it } from "vitest";
import { BADGES, EMPTY_STATS, badgesFor, contributionScore, rankContributors } from "@/lib/badges";

describe("badges", () => {
  it("are earned at their goals and show progress before", () => {
    const badges = badgesFor({ ...EMPTY_STATS, legends: 3, edits: 10, helpfulReports: 1 });
    const byId = Object.fromEntries(badges.map((b) => [b.id, b]));
    expect(byId["first-legend"]!.earned).toBe(true);
    expect(byId["legend-maker"]).toMatchObject({ earned: false, current: 3, goal: 5 });
    expect(byId["editor"]!.earned).toBe(true);
    expect(byId["guardian"]!.earned).toBe(true);
    expect(byId["connector"]).toMatchObject({ earned: false, current: 0 });
    expect(badges).toHaveLength(BADGES.length);
  });

  it("have unique ids", () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
  });
});

describe("scores and ranking", () => {
  it("weights legends most", () => {
    expect(contributionScore({ ...EMPTY_STATS, legends: 2, edits: 1, comments: 4, upvotesReceived: 3 })).toBe(20 + 3 + 4 + 3);
    expect(contributionScore(EMPTY_STATS)).toBe(0);
  });

  it("sorts, orders ties by legends then name, shares ranks for equal scores and drops zero scores", () => {
    const rows = [
      { username: "zed", stats: { ...EMPTY_STATS, comments: 10 } },
      { username: "amy", stats: { ...EMPTY_STATS, legends: 1 } },
      { username: "bob", stats: { ...EMPTY_STATS, legends: 1 } },
      { username: "cat", stats: { ...EMPTY_STATS, legends: 3 } },
      { username: "nil", stats: EMPTY_STATS },
    ];
    expect(rankContributors(rows).map((r) => [r.username, r.score, r.rank])).toEqual([
      ["cat", 30, 1],
      ["amy", 10, 2],
      ["bob", 10, 2],
      ["zed", 10, 2],
    ]);
  });
});
