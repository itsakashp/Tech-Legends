import { describe, expect, it } from "vitest";
import { compareLives, connectionsBetween, livesSentence, pairSlug, parsePair, shared } from "@/lib/compare";

const now = new Date("2026-12-09T00:00:00Z");
const turing = { born: "1912-06-23T00:00:00Z", died: "1954-06-07T00:00:00Z" };
const lovelace = { born: "1815-12-10T00:00:00Z", died: "1852-11-27T00:00:00Z" };
const vonNeumann = { born: "1903-12-28T00:00:00Z", died: "1957-02-08T00:00:00Z" };
const torvalds = { born: "1969-12-28T00:00:00Z", died: null };

describe("compare addresses", () => {
  it("round-trips pairs", () => {
    expect(pairSlug("alan-turing", "ada-lovelace")).toBe("alan-turing-vs-ada-lovelace");
    expect(parsePair("alan-turing-vs-ada-lovelace")).toEqual(["alan-turing", "ada-lovelace"]);
  });

  it("rejects malformed pairs and comparing someone with themselves", () => {
    expect(parsePair("alan-turing")).toBeNull();
    expect(parsePair("-vs-ada")).toBeNull();
    expect(parsePair("ada-vs-ada")).toBeNull();
    expect(parsePair("a b-vs-c")).toBeNull();
  });
});

describe("lives", () => {
  it("finds overlapping lives", () => {
    const lives = compareLives(turing, vonNeumann, now)!;
    expect(lives.overlap).toBe(42);
    expect(lives.elder).toBe("b");
    expect(livesSentence(["Alan Turing", "John von Neumann"], lives)).toBe(
      "John von Neumann was born 9 years before Alan Turing; their lives overlapped for 42 years.",
    );
  });

  it("describes lives that never met", () => {
    const lives = compareLives(lovelace, turing, now)!;
    expect(lives.overlap).toBe(0);
    expect(livesSentence(["Ada Lovelace", "Alan Turing"], lives)).toBe(
      "Ada Lovelace was born 97 years before Alan Turing. Alan Turing was born 60 years after Ada Lovelace died.",
    );
  });

  it("runs living legends to today and pads the axis", () => {
    const lives = compareLives(turing, torvalds, now)!;
    expect(lives.b).toEqual({ from: 1969, to: 2026, living: true });
    expect(lives.axis).toEqual({ from: 1907, to: 2031 });
    expect(compareLives({ born: null, died: null }, turing, now)).toBeNull();
  });
});

describe("shared things", () => {
  it("keeps the first list's order", () => {
    expect(shared(["AI", "Mathematics", "Hardware"], ["Hardware", "AI"])).toEqual(["AI", "Hardware"]);
  });

  it("finds the direct link and mutual connections", () => {
    const edges = [
      { from: "lovelace", to: "turing", kind: "influenced", note: "" },
      { from: "turing", to: "flowers", kind: "collaborated", note: "" },
      { from: "turing", to: "neumann", kind: "influenced", note: "" },
      { from: "neumann", to: "eckert", kind: "collaborated", note: "" },
      { from: "flowers", to: "neumann", kind: "collaborated", note: "" },
    ];
    const { direct, mutual } = connectionsBetween("turing", "neumann", edges);
    expect(direct).toEqual([edges[2]]);
    expect(mutual).toEqual(["flowers"]);
  });
});
