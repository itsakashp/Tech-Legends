import { Gamepad2 } from "lucide-react";
import type { Metadata } from "next";
import { DailyGame } from "@/components/game/daily-game";
import { GamesNav } from "@/components/game/game-parts";
import { Reveal } from "@/components/motion/primitives";
import { MAX_GUESSES } from "@/lib/daily-game";

export const metadata: Metadata = {
  title: "Guess the legend",
  description: `A new tech legend every day. Name them from a pixelated portrait and clues in ${MAX_GUESSES} guesses, then share your score.`,
  alternates: { canonical: "/play" },
};

export default function PlayPage() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <Reveal>
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <Gamepad2 className="size-4" /> Daily game
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
          Guess the <span className="text-gradient">legend</span>
        </h1>
        <p className="mt-4 max-w-2xl text-muted">
          One person who shaped computing, every day. You get {MAX_GUESSES} guesses; each wrong guess or skip sharpens the
          portrait and unlocks another clue.
        </p>
        <div className="mt-6">
          <GamesNav current="guess" />
        </div>
      </Reveal>
      <div className="mt-10">
        <DailyGame />
      </div>
    </section>
  );
}
