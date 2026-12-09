import { ArrowRight, Gamepad2 } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/motion/primitives";
import { MAX_GUESSES } from "@/lib/daily-game";

/** Home page invitation to today's guessing game. */
export function DailyGameTeaser() {
  return (
    <section className="mx-auto max-w-7xl px-5 sm:px-8">
      <Reveal>
        <Link
          href="/play"
          className="glass group flex flex-col gap-5 rounded-[32px] p-6 transition hover:border-violet/50 sm:flex-row sm:items-center sm:justify-between sm:p-8"
        >
          <div className="flex items-center gap-5">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(135deg,var(--violet),var(--cyan))] text-white">
              <Gamepad2 className="size-7" />
            </span>
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-lime">Daily game</p>
              <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Guess today&apos;s legend</h2>
              <p className="mt-1 text-sm text-muted">A pixelated portrait, five clues, {MAX_GUESSES} guesses. Share your streak.</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-2 self-start rounded-full bg-primary px-5 py-3 text-sm font-medium text-primary-fg transition group-hover:gap-3 sm:self-auto">
            Play now <ArrowRight className="size-4" />
          </span>
        </Link>
      </Reveal>
    </section>
  );
}
