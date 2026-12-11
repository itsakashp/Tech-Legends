import { describe, expect, it } from "vitest";
import { orderPuzzle, orderShareText, quoteRounds, quoteShareText, scoreOrder, scoreStats, seededShuffle, type Quoted } from "@/lib/games";

const born = (y: number) => `${y}-06-01T00:00:00.000Z`;
const people = Array.from({ length: 12 }, (_, i) => ({ slug: `p${String(i).padStart(2, "0")}`, name: `Person ${i}`, born: born(1900 + i * 7) }));
const quoted: Quoted[] = people.slice(0, 7).map((p) => ({ ...p, quote: `Quote by ${p.name}` }));

describe("seededShuffle", () => {
  it("is a stable permutation", () => {
    const a = seededShuffle([1, 2, 3, 4, 5, 6], 42);
    expect(seededShuffle([1, 2, 3, 4, 5, 6], 42)).toEqual(a);
    expect([...a].sort()).toEqual([1, 2, 3, 4, 5, 6]);
    expect(seededShuffle([1, 2, 3, 4, 5, 6], 43)).not.toEqual(a);
  });
});

describe("Who said it?", () => {
  it("builds five rounds of four distinct options including the speaker", () => {
    const rounds = quoteRounds(9, quoted, people);
    expect(rounds).toHaveLength(5);
    expect(new Set(rounds.map((r) => r.answer)).size).toBe(5);
    for (const r of rounds) {
      expect(r.options).toHaveLength(4);
      expect(new Set(r.options.map((o) => o.slug)).size).toBe(4);
      expect(r.options.map((o) => o.slug)).toContain(r.answer);
      expect(r.quote).toBe(`Quote by ${people.find((p) => p.slug === r.answer)!.name}`);
    }
  });

  it("is the same for everyone on a day, regardless of input order", () => {
    expect(quoteRounds(9, [...quoted].reverse(), [...people].reverse())).toEqual(quoteRounds(9, quoted, people));
    expect(quoteRounds(10, quoted, people)).not.toEqual(quoteRounds(9, quoted, people));
  });

  it("copes with too few people", () => {
    expect(quoteRounds(1, [], people)).toEqual([]);
    expect(quoteRounds(1, quoted.slice(0, 2), people)).toHaveLength(2);
  });
});

describe("Birth order", () => {
  it("picks five people with different birth years, not already in order", () => {
    for (let day = 1; day < 40; day++) {
      const puzzle = orderPuzzle(day, people);
      expect(puzzle).toHaveLength(5);
      const years = puzzle.map((p) => new Date(p.born!).getUTCFullYear());
      expect(new Set(years).size).toBe(5);
      expect(years).not.toEqual([...years].sort((a, b) => a - b));
    }
  });

  it("skips people without a birth date and same-year births", () => {
    const sameYear = [...people.slice(0, 3), { slug: "twin", name: "Twin", born: people[0]!.born }, { slug: "x", name: "X", born: null }];
    const puzzle = orderPuzzle(3, sameYear);
    expect(puzzle.map((p) => p.slug)).not.toContain("x");
    expect(new Set(puzzle.map((p) => p.born)).size).toBe(puzzle.length);
  });

  it("scores each position", () => {
    const five = people.slice(0, 5);
    expect(scoreOrder(five.map((p) => p.slug), five)).toEqual([true, true, true, true, true]);
    expect(scoreOrder(["p01", "p00", "p02", "p04", "p03"], five)).toEqual([false, false, true, false, false]);
  });
});

describe("sharing and stats", () => {
  it("formats share text", () => {
    expect(quoteShareText(12, [true, true, false, true, true], "https://x.test/play/quotes")).toBe(
      "Tech Legends · Who said it? #12 4/5\n🟩🟩🟥🟩🟩\nhttps://x.test/play/quotes",
    );
    expect(orderShareText(3, [true, false, false, true, true], "u")).toBe("Tech Legends · Birth order #3 3/5\n🟩🟥🟥🟩🟩\nu");
  });

  it("counts streaks of consecutive days and averages", () => {
    const s = scoreStats({ 1: 5, 2: 3, 4: 4, 5: 5, 6: 2 }, 6, 5);
    expect(s).toMatchObject({ played: 5, perfect: 2, average: 3.8, current: 3, best: 3 });
    expect(s.distribution).toEqual([0, 0, 1, 1, 1, 2]);
    expect(scoreStats({ 4: 1 }, 5, 5).current).toBe(1);
    expect(scoreStats({ 2: 1 }, 5, 5).current).toBe(0);
  });
});
