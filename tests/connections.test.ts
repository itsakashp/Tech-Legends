import { describe, expect, it } from "vitest";
import { CURATED_CONNECTIONS } from "../scripts/data/connections";
import { CURATED } from "../scripts/data/curation";
import {
  connectionSchema,
  groupConnections,
  kindInfo,
  layoutGraph,
  NOTE_CHARS,
  normalizeEdge,
  toEdge,
  type ConnectionEdge,
} from "@/lib/connections";

describe("curated connections", () => {
  const slugs = new Set(CURATED.map((l) => l.slug));

  it("only link curated legends, never to themselves", () => {
    for (const c of CURATED_CONNECTIONS) {
      expect(slugs.has(c.from), c.from).toBe(true);
      expect(slugs.has(c.to), c.to).toBe(true);
      expect(c.from).not.toBe(c.to);
    }
  });

  it("have no duplicates, in either direction for symmetric kinds", () => {
    const keys = CURATED_CONNECTIONS.map((c) => {
      const e = normalizeEdge(c.kind, c.from, c.to);
      return `${e.kind}:${e.from}:${e.to}`;
    });
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("explain every connection briefly", () => {
    for (const c of CURATED_CONNECTIONS) {
      expect(c.note.length, c.note).toBeGreaterThan(5);
      expect(c.note.length, c.note).toBeLessThanOrEqual(NOTE_CHARS);
    }
  });
});

describe("connection edges", () => {
  it("stores directed relations from the influencer or mentor", () => {
    expect(toEdge("influenced:out", "b", "a")).toEqual({ kind: "influenced", from: "b", to: "a" });
    expect(toEdge("mentored:in", "b", "a")).toEqual({ kind: "mentored", from: "a", to: "b" });
  });

  it("stores symmetric relations in one canonical order", () => {
    expect(toEdge("collaborated:out", "b", "a")).toEqual({ kind: "collaborated", from: "a", to: "b" });
    expect(toEdge("cofounded:out", "a", "b")).toEqual(toEdge("cofounded:out", "b", "a"));
    expect(kindInfo("cofounded").symmetric).toBe(true);
  });

  it("validates the add-connection form", () => {
    expect(connectionSchema.safeParse({ relation: "influenced:out", other: "alan-turing" }).success).toBe(true);
    expect(connectionSchema.safeParse({ relation: "collaborated:in", other: "alan-turing" }).success).toBe(false);
    expect(connectionSchema.safeParse({ relation: "influenced:out", other: " " }).success).toBe(false);
    expect(connectionSchema.safeParse({ relation: "influenced:out", other: "x", note: "n".repeat(NOTE_CHARS + 1) }).success).toBe(
      false,
    );
  });
});

describe("grouping a legend's connections", () => {
  const edges: ConnectionEdge[] = [
    { id: "1", kind: "influenced", from: "turing", to: "neumann", note: "" },
    { id: "2", kind: "influenced", from: "lovelace", to: "turing", note: "Objection" },
    { id: "3", kind: "collaborated", from: "flowers", to: "turing", note: "" },
    { id: "4", kind: "mentored", from: "church", to: "turing", note: "" },
    { id: "5", kind: "collaborated", from: "x", to: "y", note: "" },
  ];
  const names: Record<string, string> = { neumann: "John", lovelace: "Ada", flowers: "Tommy" };

  it("labels each side and drops legends it can't find", () => {
    const groups = groupConnections("turing", edges, (id) => names[id]);
    expect(groups.map((g) => [g.label, g.items.map((i) => i.other)])).toEqual([
      ["Influenced by", ["Ada"]],
      ["Influenced", ["John"]],
      ["Worked with", ["Tommy"]],
    ]);
    expect(groups[0]!.items[0]!.note).toBe("Objection");
  });
});

describe("graph layout", () => {
  const nodes = [...new Set(CURATED_CONNECTIONS.flatMap((c) => [c.from, c.to]))];
  const links = CURATED_CONNECTIONS.map((c) => [nodes.indexOf(c.from), nodes.indexOf(c.to)] as [number, number]);

  it("is deterministic and finite", () => {
    const a = layoutGraph(nodes.length, links, { aspect: 1.6 });
    expect(layoutGraph(nodes.length, links, { aspect: 1.6 })).toEqual(a);
    expect(a.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
  });

  it("keeps portraits apart and connected legends close", () => {
    const pos = layoutGraph(nodes.length, links, { aspect: 1.6 });
    const dist = (i: number, j: number) => Math.hypot(pos[i]!.x - pos[j]!.x, pos[i]!.y - pos[j]!.y);
    let min = Infinity;
    let sum = 0;
    let pairs = 0;
    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        min = Math.min(min, dist(i, j));
        sum += dist(i, j);
        pairs++;
      }
    }
    const linked = links.reduce((s, [a, b]) => s + dist(a, b), 0) / links.length;
    expect(min).toBeGreaterThan(70);
    expect(linked).toBeLessThan((sum / pairs) * 0.5);
  });

  it("handles tiny graphs", () => {
    expect(layoutGraph(0, [])).toEqual([]);
    expect(layoutGraph(1, [])).toHaveLength(1);
  });
});
