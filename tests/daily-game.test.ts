import { describe, expect, it } from "vitest";
import {
  buildClues,
  dayNumber,
  gameStats,
  isPlayableDay,
  localDayNumber,
  MASK,
  maskName,
  MAX_GUESSES,
  pickDaily,
  shareText,
} from "@/lib/daily-game";

describe("daily puzzle numbering", () => {
  it("counts days from the first puzzle", () => {
    expect(dayNumber("2026-12-01")).toBe(1);
    expect(dayNumber("2026-12-09")).toBe(9);
    expect(dayNumber("2027-01-01")).toBe(32);
  });

  it("uses the visitor's local calendar date", () => {
    expect(localDayNumber(new Date(2026, 11, 9, 23, 59))).toBe(9);
    expect(localDayNumber(new Date(2026, 11, 10, 0, 1))).toBe(10);
  });

  it("only accepts days that are current somewhere on Earth", () => {
    const now = new Date("2026-12-09T12:00:00Z");
    expect(isPlayableDay(8, now)).toBe(true);
    expect(isPlayableDay(9, now)).toBe(true);
    expect(isPlayableDay(10, now)).toBe(true);
    expect(isPlayableDay(11, now)).toBe(false);
    expect(isPlayableDay(0, new Date("2026-12-01T00:00:00Z"))).toBe(false);
  });
});

describe("choosing the day's legend", () => {
  const ids = ["a", "b", "c", "d", "e"];

  it("is deterministic", () => {
    expect(pickDaily(42, ids, [])).toBe(pickDaily(42, ids, []));
  });

  it("avoids recent answers until everyone has had a turn", () => {
    expect(pickDaily(7, ids, ["a", "b", "c", "d"])).toBe("e");
    expect(ids).toContain(pickDaily(7, ids, ids));
    expect(pickDaily(7, [], [])).toBeNull();
  });

  it("spreads picks across the pool", () => {
    const seen = new Set(Array.from({ length: 60 }, (_, d) => pickDaily(d + 1, ids, [])));
    expect(seen.size).toBe(ids.length);
  });
});

describe("clues", () => {
  it("masks every part of the name, including possessives and hyphenated forms", () => {
    expect(maskName("Alan Turing's machine and Turing-complete languages", "Alan Turing")).toBe(
      `${MASK}'s machine and ${MASK}-complete languages`,
    );
    expect(maskName("Von Neumann architecture", "John von Neumann")).toBe(`${MASK} architecture`);
    expect(maskName("Designed by Guido van Rossum", "Guido van Rossum")).toBe(`Designed by ${MASK}`);
    expect(maskName("Inventor of the Turing test", "Alan Turing")).toBe(`Inventor of the ${MASK} test`);
    expect(maskName("Codd's relational model", "Edgar F. Codd")).toBe(`${MASK}'s relational model`);
  });

  it("go from vague to specific without naming the answer", () => {
    const clues = buildClues({
      name: "Grace Hopper",
      born: "1906-12-09T00:00:00.000Z",
      died: "1992-01-01T00:00:00.000Z",
      POB: "New York City, New York, United States",
      knownFor: "Pioneered compilers and COBOL",
      fields: ["Programming Languages", "Software Engineering"],
      quote: "",
      about:
        "Grace Hopper was a computer pioneer. Hopper's team built one of the first compilers, which turned words into machine code. She later championed COBOL.",
    });
    expect(clues.map((c) => c.label)).toEqual(["Era and field", "Birthplace", "Known for", "From their story", "Initials"]);
    expect(clues[0]!.text).toBe("Born in the 1900s · Programming Languages, Software Engineering");
    expect(clues[1]!.text).toBe("Born in United States");
    expect(clues[3]!.text).toBe(`${MASK}'s team built one of the first compilers, which turned words into machine code.`);
    expect(clues[4]!.text).toBe("G. H. · 1906–1992");
    expect(clues.some((c) => /hopper|grace/i.test(c.text))).toBe(false);
  });

  it("prefers a quote and marks living legends", () => {
    const clues = buildClues({
      name: "Linus Torvalds",
      born: "1969-12-28T00:00:00.000Z",
      died: null,
      POB: "Helsinki, Finland",
      knownFor: "Created Linux and Git",
      fields: ["Operating Systems"],
      quote: "Talk is cheap. Show me the code.",
    });
    expect(clues[3]).toEqual({ label: "In their words", text: "“Talk is cheap. Show me the code.”" });
    expect(clues[4]!.text).toBe("L. T. · 1969–present");
  });
});

describe("sharing and stats", () => {
  it("builds a spoiler-free share text", () => {
    expect(shareText(9, ["miss", "skip", "hit"], "https://x.test/play")).toBe(
      `Tech Legends daily #9 3/${MAX_GUESSES}\n🟥⬜🟩\nhttps://x.test/play`,
    );
    expect(shareText(9, Array(MAX_GUESSES).fill("miss"), "u").split("\n")[0]).toBe(`Tech Legends daily #9 X/${MAX_GUESSES}`);
  });

  it("tracks streaks and the guess distribution", () => {
    const stats = gameStats(
      {
        1: { result: "won", guesses: 2 },
        2: { result: "won", guesses: 3 },
        3: { result: "lost", guesses: 6 },
        5: { result: "won", guesses: 1 },
        6: { result: "won", guesses: 2 },
        7: { result: "won", guesses: 2 },
      },
      8,
    );
    expect(stats).toEqual({ played: 6, wins: 5, current: 3, best: 3, distribution: [1, 3, 1, 0, 0, 0] });
    expect(gameStats({ 1: { result: "won", guesses: 1 } }, 5).current).toBe(0);
  });
});
