"use server";

import { isPlayableDay } from "@/lib/daily-game";
import { orderPuzzle, QUOTE_ROUNDS, quoteRounds, scoreOrder, type QuoteRound } from "@/lib/games";
import { getGamePeople, getQuoted, type GameLegend } from "@/lib/games-queries";

type Fail = { ok: false; error: string };
const UNAVAILABLE: Fail = { ok: false, error: "That puzzle isn't available. Reload to get today's." };

const validDay = (day: number) => Number.isInteger(day) && isPlayableDay(day, new Date());
const validSlugs = (xs: unknown, max: number): xs is string[] =>
  Array.isArray(xs) && xs.length <= max && xs.every((x) => typeof x === "string" && x.length <= 120);

export type QuoteGameState = {
  day: number;
  rounds: Omit<QuoteRound, "answer">[];
  /** One entry per answered round: whether the pick was right, and who really said it. */
  results: { pick: string; answer: string; correct: boolean }[];
  done: boolean;
};

/** Replays a day's picks. Answers are only revealed for rounds already played. */
export async function playQuotes(day: number, picks: string[]): Promise<{ ok: true; state: QuoteGameState } | Fail> {
  if (!validDay(day)) return UNAVAILABLE;
  if (!validSlugs(picks, QUOTE_ROUNDS)) return { ok: false, error: "Invalid answers." };
  const people = await getGamePeople();
  const rounds = quoteRounds(day, await getQuoted(people), people);
  if (rounds.length === 0) return { ok: false, error: "There aren't enough quotes for a game yet." };
  const results = picks.slice(0, rounds.length).map((pick, i) => ({ pick, answer: rounds[i]!.answer, correct: pick === rounds[i]!.answer }));
  return {
    ok: true,
    state: { day, rounds: rounds.map(({ quote, options }) => ({ quote, options })), results, done: results.length === rounds.length },
  };
}

export type OrderGameState = {
  day: number;
  people: Omit<GameLegend, "born">[];
  result: { order: string[]; marks: boolean[]; correct: string[]; years: Record<string, number> } | null;
};

/** The day's five legends; with a guess (every slug, earliest first), also the marks and birth years. */
export async function playOrder(day: number, guess: string[] | null): Promise<{ ok: true; state: OrderGameState } | Fail> {
  if (!validDay(day)) return UNAVAILABLE;
  const puzzle = orderPuzzle(day, await getGamePeople());
  if (puzzle.length === 0) return { ok: false, error: "There aren't enough legends for a game yet." };
  const people = puzzle.map(({ slug, name, image, knownFor }) => ({ slug, name, image, knownFor }));
  if (guess === null) return { ok: true, state: { day, people, result: null } };

  const slugs = new Set(puzzle.map((p) => p.slug));
  if (!validSlugs(guess, puzzle.length) || guess.length !== puzzle.length || new Set(guess).size !== guess.length || !guess.every((s) => slugs.has(s))) {
    return { ok: false, error: "Put all five legends in order first." };
  }
  const years = Object.fromEntries(puzzle.map((p) => [p.slug, new Date(p.born!).getUTCFullYear()]));
  const correct = [...puzzle].sort((a, b) => years[a.slug]! - years[b.slug]!).map((p) => p.slug);
  return { ok: true, state: { day, people, result: { order: guess, marks: scoreOrder(guess, puzzle), correct, years } } };
}
