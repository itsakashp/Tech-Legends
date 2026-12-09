"use server";

import { buildClues, isPlayableDay, MAX_GUESSES, PIXELATION, type Clue, type GuessResult } from "@/lib/daily-game";
import { getDailyLegend } from "@/lib/daily-game-queries";
import { isCloudinaryUrl, portrait, withTransform } from "@/lib/images/url";

export type GameState = {
  day: number;
  results: GuessResult[];
  status: "playing" | "won" | "lost";
  clues: Clue[];
  /** Portrait for the current step: pixelated while playing, sharp once the game is over. */
  image: string;
  /** Pixel size to fake with CSS when the image host can't pixelate (local development). */
  cssBlur: number;
  answer: { slug: string; name: string; knownFor: string; born: string | null; died: string | null } | null;
};

/**
 * Replays a day's guesses (legend slugs, "" for a skip) and returns what the player may see now.
 * Stateless: progress lives in the player's browser, and the answer only leaves the server once
 * the game is over.
 */
export async function playDaily(day: number, guesses: string[]): Promise<{ ok: true; state: GameState } | { ok: false; error: string }> {
  if (!Number.isInteger(day) || !isPlayableDay(day, new Date())) {
    return { ok: false, error: "That puzzle isn't available. Reload to get today's." };
  }
  if (!Array.isArray(guesses) || guesses.length > MAX_GUESSES || guesses.some((g) => typeof g !== "string" || g.length > 120)) {
    return { ok: false, error: "Invalid guesses." };
  }
  const legend = await getDailyLegend(day);
  if (!legend) return { ok: false, error: "There's no puzzle today. Check back soon." };

  const results: GuessResult[] = [];
  for (const g of guesses) {
    results.push(g === legend.slug ? "hit" : g ? "miss" : "skip");
    if (g === legend.slug) break;
  }
  const status = results.at(-1) === "hit" ? "won" : results.length >= MAX_GUESSES ? "lost" : "playing";
  const clues = buildClues(legend);
  const step = Math.min(results.length, MAX_GUESSES - 1);
  const square = withTransform(portrait(legend.image, "1:1"), "w_480");

  return {
    ok: true,
    state: {
      day,
      results,
      status,
      clues: status === "playing" ? clues.slice(0, Math.min(step + 1, clues.length)) : clues,
      image: status === "playing" ? withTransform(square, `e_pixelate:${PIXELATION[step]}`) : square,
      cssBlur: status === "playing" && !isCloudinaryUrl(legend.image) ? PIXELATION[step] / 2 : 0,
      answer:
        status === "playing"
          ? null
          : { slug: legend.slug, name: legend.name, knownFor: legend.knownFor, born: legend.born, died: legend.died },
    },
  };
}
