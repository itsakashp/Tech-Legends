import { describe, expect, it } from "vitest";
import { chainCandidates, chainSlug, longestChains, shortestChain, stepPhrase } from "@/lib/degrees";

const e = (kind: "influenced" | "mentored" | "collaborated" | "cofounded", from: string, to: string) => ({ kind, from, to, note: "" });

// a —influenced→ b —worked with— c ←mentored— d ; e —co-founded— f (separate)
const edges = [e("influenced", "a", "b"), e("collaborated", "b", "c"), e("mentored", "d", "c"), e("cofounded", "e", "f")];

describe("chain addresses", () => {
  it("joins with -to- and tries every split", () => {
    expect(chainSlug("ada-lovelace", "linus-torvalds")).toBe("ada-lovelace-to-linus-torvalds");
    expect(chainCandidates("ada-lovelace-to-linus-torvalds")).toEqual([["ada-lovelace", "linus-torvalds"]]);
    expect(chainCandidates("tom-to-jerry-to-spike")).toEqual([
      ["tom", "jerry-to-spike"],
      ["tom-to-jerry", "spike"],
    ]);
    expect(chainCandidates("ada-to-ada")).toEqual([]);
    expect(chainCandidates("nothing-here")).toEqual([]);
    expect(chainCandidates("-to-x")).toEqual([]);
  });
});

describe("shortestChain", () => {
  it("finds the shortest path across directions and kinds", () => {
    const chain = shortestChain(edges, "a", "d")!;
    expect(chain.map((s) => [s.from, s.to])).toEqual([
      ["a", "b"],
      ["b", "c"],
      ["c", "d"],
    ]);
    expect(chain.map(stepPhrase)).toEqual(["influenced", "worked with", "was mentored by"]);
  });

  it("reads directed steps from the traveller's side", () => {
    const back = shortestChain(edges, "d", "a")!;
    expect(back.map(stepPhrase)).toEqual(["mentored", "worked with", "was influenced by"]);
    expect(shortestChain(edges, "e", "f")!.map(stepPhrase)).toEqual(["co-founded a company with"]);
  });

  it("returns null when not linked and [] for the same legend", () => {
    expect(shortestChain(edges, "a", "e")).toBeNull();
    expect(shortestChain(edges, "a", "zzz")).toBeNull();
    expect(shortestChain(edges, "a", "a")).toEqual([]);
  });

  it("prefers the shorter route", () => {
    const withShortcut = [...edges, e("collaborated", "a", "d")];
    expect(shortestChain(withShortcut, "a", "d")).toHaveLength(1);
  });
});

describe("longestChains", () => {
  it("lists far-apart pairs, each legend once", () => {
    expect(longestChains(edges, 4)).toEqual([
      { from: "a", to: "d", length: 3 },
      { from: "b", to: "c", length: 1 },
      { from: "e", to: "f", length: 1 },
    ]);
    expect(longestChains(edges, 1)).toEqual([{ from: "a", to: "d", length: 3 }]);
  });
});
