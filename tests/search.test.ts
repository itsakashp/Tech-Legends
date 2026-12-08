import { describe, expect, it } from "vitest";
import { buildSnippet, matchedInHeadline, MAX_TERMS, searchTerms } from "@/lib/search";

describe("search terms", () => {
  it("splits, lowercases, strips punctuation and de-duplicates", () => {
    expect(searchTerms('  "Bell Labs", unix  UNIX! ')).toEqual(["bell", "labs", "unix"]);
    expect(searchTerms("C++ C# node.js")).toEqual(["c++", "c#", "node.js"]);
    expect(searchTerms("   ")).toEqual([]);
  });

  it("caps the number of terms", () => {
    expect(searchTerms("a b c d e f g h")).toHaveLength(MAX_TERMS);
  });
});

describe("bio snippets", () => {
  const bio =
    "Grace Hopper earned a PhD in mathematics from Yale and joined the US Navy Reserve during the Second World War. " +
    "At the Eckert–Mauchly company she developed the A-0 system in 1952, one of the first compilers, and argued for English-like programs.";

  it("returns the first match with surrounding words and ellipses", () => {
    const s = buildSnippet(bio, ["compilers"], 30);
    expect(s?.match).toBe("compilers");
    expect(s?.before.startsWith("…")).toBe(true);
    expect(s?.after.endsWith("…")).toBe(true);
    expect(`${s?.before}${s?.match}${s?.after}`).toContain("first compilers");
  });

  it("keeps the original casing of the match and picks the earliest term", () => {
    expect(buildSnippet(bio, ["navy", "yale"])?.match).toBe("Yale");
  });

  it("returns null when nothing matches", () => {
    expect(buildSnippet(bio, ["kubernetes"])).toBeNull();
    expect(buildSnippet("", ["navy"])).toBeNull();
  });

  it("skips the snippet when the headline already explains the match", () => {
    expect(matchedInHeadline(["hopper"], "Grace Hopper", "Built one of the first compilers")).toBe(true);
    expect(matchedInHeadline(["navy"], "Grace Hopper", "Built one of the first compilers")).toBe(false);
  });
});
