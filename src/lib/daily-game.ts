/**
 * "Guess the legend": one legend a day, six guesses. A pixelated portrait sharpens and a new clue
 * appears after every wrong guess or skip. Pure helpers shared by the server action, the page and tests.
 */

/** Puzzle #1 was played on this date. */
export const GAME_EPOCH = "2026-12-01";
export const MAX_GUESSES = 6;
/** Cloudinary pixel size of the portrait before guess 1, 2, … 6 (on a 480px image). */
export const PIXELATION = [40, 30, 22, 15, 10, 6] as const;

const DAY_MS = 86_400_000;
const epoch = Date.parse(`${GAME_EPOCH}T00:00:00Z`);

/** Puzzle number for a calendar date ("YYYY-MM-DD"). */
export const dayNumber = (ymd: string) => Math.round((Date.parse(`${ymd}T00:00:00Z`) - epoch) / DAY_MS) + 1;

/** Today's puzzle in the visitor's own time zone. */
export function localDayNumber(now: Date) {
  const ymd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return dayNumber(ymd);
}

export const utcDayNumber = (now: Date) => dayNumber(now.toISOString().slice(0, 10));

/** Somewhere on Earth it is this day: up to a day either side of UTC. */
export const isPlayableDay = (day: number, now: Date) => day >= 1 && Math.abs(day - utcDayNumber(now)) <= 1;

function hash(n: number) {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Picks the legend for a day from sorted candidate ids, skipping ones used recently when possible.
 * Deterministic, so concurrent first requests agree.
 */
export function pickDaily(day: number, candidates: string[], recent: string[]): string | null {
  if (candidates.length === 0) return null;
  const used = new Set(recent);
  const fresh = candidates.filter((id) => !used.has(id));
  const pool = fresh.length > 0 ? fresh : candidates;
  return pool[hash(day) % pool.length]!;
}

const NAME_PARTICLES = ["van", "von", "de", "der", "da", "di", "du", "le", "la"];
const PARTICLES = new Set([...NAME_PARTICLES, "of", "the"]);
export const MASK = "▇▇▇";

/** Hides every part of the name (and its possessive) so clues can't give the answer away. */
export function maskName(text: string, name: string): string {
  const parts = name
    .split(/[\s.\-–]+/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 2 && !PARTICLES.has(p.toLowerCase()));
  let out = text;
  for (const part of parts.sort((a, b) => b.length - a.length)) {
    const escaped = part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`(?<![\\p{L}])${escaped}(?![\\p{L}])`, "giu"), MASK);
  }
  // "von ▇▇▇" still gives it away, so particles in front of a masked word go too.
  out = out.replace(new RegExp(`(?<![\\p{L}])(?:${NAME_PARTICLES.join("|")})\\s+(?=${MASK})`, "giu"), "");
  return out.replace(new RegExp(`${MASK}(\\s+${MASK})+`, "g"), MASK);
}

export type ClueSource = {
  name: string;
  born: string | null;
  died: string | null;
  POB: string;
  knownFor: string;
  fields: string[];
  quote?: string;
  about?: string;
};

export type Clue = { label: string; text: string };

const year = (iso: string | null) => (iso ? new Date(iso).getUTCFullYear() : null);

function storySentence(about: string, name: string) {
  const sentences = about
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z“"])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 40 && s.length <= 260);
  // The opening line usually names them outright; a later one says more without being a giveaway.
  const pick = sentences[1] ?? sentences[0];
  return pick ? maskName(pick, name) : "";
}

/** Five clues, from vague to almost a giveaway. */
export function buildClues(l: ClueSource): Clue[] {
  const born = year(l.born);
  const died = year(l.died);
  const decade = born ? `${Math.floor(born / 10) * 10}s` : "an unknown year";
  const country = l.POB.split(",").pop()?.trim() || "somewhere we don't know";
  const story = l.quote ? `“${maskName(l.quote, l.name)}”` : storySentence(l.about ?? "", l.name);
  const initials = l.name
    .split(/\s+/)
    .filter((w) => !PARTICLES.has(w.toLowerCase()))
    .map((w) => `${w[0]!.toUpperCase()}.`)
    .join(" ");

  return [
    { label: "Era and field", text: `Born in the ${decade} · ${l.fields.slice(0, 3).join(", ") || "Computing"}` },
    { label: "Birthplace", text: `Born in ${country}` },
    { label: "Known for", text: maskName(l.knownFor, l.name) || "Shaped computing as we know it" },
    { label: l.quote ? "In their words" : "From their story", text: story || "Their story is still being written here." },
    { label: "Initials", text: `${initials} · ${born ?? "?"}–${died ?? (born ? "" : "?")}`.replace(/–$/, "–present") },
  ];
}

export type GuessResult = "hit" | "miss" | "skip";

const SQUARE: Record<GuessResult, string> = { hit: "🟩", miss: "🟥", skip: "⬜" };

export function shareText(day: number, results: GuessResult[], url: string) {
  const won = results.at(-1) === "hit";
  return [
    `Tech Legends daily #${day} ${won ? results.length : "X"}/${MAX_GUESSES}`,
    results.map((r) => SQUARE[r]).join(""),
    url,
  ].join("\n");
}

export type PlayedDay = { result: "won" | "lost"; guesses: number };

/** Played, won, current and best streak, and how many guesses each win took. */
export function gameStats(history: Record<number, PlayedDay>, today: number) {
  const days = Object.keys(history)
    .map(Number)
    .sort((a, b) => a - b);
  const wins = days.filter((d) => history[d]!.result === "won");
  let best = 0;
  let run = 0;
  let prev: number | null = null;
  for (const d of days) {
    run = history[d]!.result === "won" ? (prev !== null && d === prev + 1 && run > 0 ? run + 1 : 1) : 0;
    best = Math.max(best, run);
    prev = d;
  }
  // The streak is still alive if the last win was today or yesterday.
  let current = 0;
  for (let d = history[today] ? today : today - 1; history[d]?.result === "won"; d--) current++;
  const distribution = Array.from({ length: MAX_GUESSES }, (_, i) => wins.filter((d) => history[d]!.guesses === i + 1).length);
  return { played: days.length, wins: wins.length, current, best, distribution };
}
