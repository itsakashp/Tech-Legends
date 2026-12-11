import { Quote } from "lucide-react";
import type { Metadata } from "next";
import { GamesNav } from "@/components/game/game-parts";
import { QuoteGame } from "@/components/game/quote-game";
import { Reveal } from "@/components/motion/primitives";
import { QUOTE_ROUNDS } from "@/lib/games";

export const metadata: Metadata = {
  title: "Who said it?",
  description: `${QUOTE_ROUNDS} quotes from computing pioneers every day. Pick who said each one, then share your score.`,
  alternates: { canonical: "/play/quotes" },
};

export default function QuotesPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <Reveal>
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <Quote className="size-4" /> Daily game
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
          Who said <span className="text-gradient">it?</span>
        </h1>
        <p className="mt-4 max-w-2xl text-muted">
          {QUOTE_ROUNDS} quotes from the people who built computing. Pick who said each one. New quotes every day.
        </p>
        <div className="mt-6">
          <GamesNav current="quotes" />
        </div>
      </Reveal>
      <div className="mt-10">
        <QuoteGame />
      </div>
    </section>
  );
}
