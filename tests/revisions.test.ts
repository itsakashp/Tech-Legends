import { describe, expect, it } from "vitest";
import { changedKeys, condense, diffList, diffWords, pick, trackedFromInput, type Tracked } from "@/lib/revisions";

const base: Tracked = trackedFromInput({
  name: "Grace Hopper",
  knownFor: "Pioneered compilers",
  fields: ["Programming Languages"],
  born: "1906-12-09",
  died: "1992-01-01",
  POB: "New York City, United States",
  awards: ["National Medal of Technology"],
  about: "Grace Hopper wrote one of the first compilers.",
  sourceUrl: "https://en.wikipedia.org/wiki/Grace_Hopper",
});

describe("tracked facts", () => {
  it("fills optional fields with empty values", () => {
    expect(base.quote).toBe("");
    expect(base.quoteSource).toBe("");
  });

  it("finds changed fields in display order, comparing lists by value", () => {
    const after = { ...base, about: "Grace Hopper wrote the first compiler.", fields: ["Programming Languages"], name: "Grace M. Hopper" };
    expect(changedKeys(base, after)).toEqual(["name", "about"]);
    expect(changedKeys(base, { ...base, awards: [...base.awards, "Presidential Medal of Freedom"] })).toEqual(["awards"]);
    expect(changedKeys(base, base)).toEqual([]);
  });

  it("only compares fields present in the newer version", () => {
    expect(changedKeys(base, { died: "1992-01-01", POB: "Arlington" })).toEqual(["POB"]);
  });

  it("picks a subset of fields", () => {
    expect(pick(base, ["name", "born"])).toEqual({ name: "Grace Hopper", born: "1906-12-09" });
  });
});

describe("diffs", () => {
  const rebuild = (parts: ReturnType<typeof diffWords>, keep: "add" | "del") =>
    parts
      .filter((p) => p.type === "same" || p.type === keep)
      .map((p) => p.text)
      .join("");

  it("marks the words that changed and can rebuild both texts", () => {
    const before = "Grace Hopper wrote one of the first compilers in 1952.";
    const after = "Grace Hopper wrote the first working compiler in 1952.";
    const parts = diffWords(before, after);
    expect(rebuild(parts, "del")).toBe(before);
    expect(rebuild(parts, "add")).toBe(after);
    const added = parts.filter((p) => p.type === "add").map((p) => p.text.trim());
    const removed = parts.filter((p) => p.type === "del").map((p) => p.text.trim());
    expect(added).toEqual(expect.arrayContaining(["working", "compiler"]));
    expect(removed).toEqual(expect.arrayContaining(["compilers"]));
    expect(parts.find((p) => p.type === "same")?.text).toBe("Grace Hopper wrote ");
  });

  it("handles empty sides", () => {
    expect(diffWords("", "New text")).toEqual([{ type: "add", text: "New text" }]);
    expect(diffWords("Old", "")).toEqual([{ type: "del", text: "Old" }]);
    expect(diffWords("Same", "Same")).toEqual([{ type: "same", text: "Same" }]);
  });

  it("condenses long unchanged text around the changes", () => {
    const long = Array.from({ length: 80 }, (_, i) => `word${i}`).join(" ");
    const parts = condense(diffWords(`${long} old ending.`, `${long} new ending.`));
    expect(parts[0]!.text.startsWith("… ")).toBe(true);
    expect(parts[0]!.text.length).toBeLessThan(100);
    expect(parts.filter((p) => p.type !== "same").map((p) => p.text)).toEqual(["old", "new"]);
    expect(condense([{ type: "same", text: long }])).toEqual([{ type: "same", text: long }]);
  });

  it("lists added and removed items", () => {
    expect(diffList(["A", "B"], ["B", "C"])).toEqual({ added: ["C"], removed: ["A"] });
  });
});
