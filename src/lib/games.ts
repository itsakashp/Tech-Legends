/**
 * Two more daily games, built the same way as "Guess the legend": a seeded puzzle per day number,
 * checked on the server, with progress kept in the player's browser.
 * - "Who said it?": five quotes, each with the speaker and three others to choose from.
 * - "Birth order": five legends to put in order of birth.
 */
import { mulberry32 } from "@/lib/connections";
import { eraForYear } from "@/lib/constants";

export const QUOTE_ROUNDS = 5;
export const ORDER_SIZE = 5;
const OPTIONS = 4;

/** Fisher–Yates with a seeded generator, so every player gets the same puzzle. */
export function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  const rand = mulberry32(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const year = (iso: string | null) => (iso ? new Date(iso).getUTCFullYear() : null);

export type GamePerson = { slug: string; name: string; born: string | null };
export type Quoted = GamePerson & { quote: string };
export type QuoteRound = { quote: string; answer: string; options: { slug: string; name: string }[] };

/** The day's quotes. Wrong options come from the speaker's era where possible, so the guess isn't just "who's old". */
export function quoteRounds(day: number, quoted: Quoted[], everyone: GamePerson[]): QuoteRound[] {
  if (quoted.length === 0 || everyone.length < OPTIONS) return [];
  const sorted = (xs: GamePerson[]) => [...xs].sort((a, b) => (a.slug < b.slug ? -1 : 1));
  const picks = seededShuffle(sorted(quoted) as Quoted[], day * 7919 + 1).slice(0, QUOTE_ROUNDS);
  return picks.map((q, i) => {
    const seed = day * 104_729 + i;
    const era = eraForYear(year(q.born))?.id;
    const others = sorted(everyone).filter((p) => p.slug !== q.slug);
    const sameEra = others.filter((p) => era && eraForYear(year(p.born))?.id === era);
    const pool = [...seededShuffle(sameEra, seed), ...seededShuffle(others.filter((p) => !sameEra.includes(p)), seed + 1)];
    const options = seededShuffle([q, ...pool.slice(0, OPTIONS - 1)], seed + 2).map(({ slug, name }) => ({ slug, name }));
    return { quote: q.quote, answer: q.slug, options };
  });
}

/** The day's five legends for "Birth order", all born in different years, shown in a jumbled order. */
export function orderPuzzle<T extends GamePerson>(day: number, people: T[]): T[] {
  const dated = [...people].filter((p) => year(p.born) !== null).sort((a, b) => (a.slug < b.slug ? -1 : 1));
  const chosen: T[] = [];
  const years = new Set<number>();
  for (const p of seededShuffle(dated, day * 6151 + 3)) {
    const y = year(p.born)!;
    if (years.has(y)) continue;
    years.add(y);
    chosen.push(p);
    if (chosen.length === ORDER_SIZE) break;
  }
  if (chosen.length < 2) return [];
  const shown = seededShuffle(chosen, day * 3571 + 5);
  // Never hand out a puzzle that's already solved.
  return isBirthOrder(shown) ? [...shown.slice(1), shown[0]!] : shown;
}

const isBirthOrder = (xs: GamePerson[]) => xs.every((p, i) => i === 0 || year(xs[i - 1]!.born)! <= year(p.born)!);

/** Which positions of a guessed order (slugs, earliest first) are right. */
export function scoreOrder(guess: string[], people: GamePerson[]): boolean[] {
  const correct = [...people].sort((a, b) => year(a.born)! - year(b.born)!).map((p) => p.slug);
  return correct.map((slug, i) => guess[i] === slug);
}

const squares = (marks: boolean[]) => marks.map((m) => (m ? "🟩" : "🟥")).join("");

export function quoteShareText(day: number, marks: boolean[], url: string) {
  return [`Tech Legends · Who said it? #${day} ${marks.filter(Boolean).length}/${marks.length}`, squares(marks), url].join("\n");
}

export function orderShareText(day: number, marks: boolean[], url: string) {
  return [`Tech Legends · Birth order #${day} ${marks.filter(Boolean).length}/${marks.length}`, squares(marks), url].join("\n");
}

/** Played, perfect games, average score, and the current and best run of consecutive days played. */
export function scoreStats(history: Record<number, number>, today: number, max: number) {
  const days = Object.keys(history)
    .map(Number)
    .sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && days[i] === days[i - 1]! + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  let current = 0;
  for (let d = history[today] !== undefined ? today : today - 1; history[d] !== undefined; d--) current++;
  const scores = days.map((d) => history[d]!);
  return {
    played: days.length,
    perfect: scores.filter((s) => s === max).length,
    average: scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : 0,
    current,
    best,
    distribution: Array.from({ length: max + 1 }, (_, score) => scores.filter((s) => s === score).length),
  };
}
