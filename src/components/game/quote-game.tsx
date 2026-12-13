"use client";

import { ArrowRight, Check, LoaderCircle, Quote, Trophy, X } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { playQuotes, type QuoteGameState } from "@/actions/games";
import { celebrate } from "@/components/motion/confetti";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { localDayNumber } from "@/lib/daily-game";
import { quoteShareText, scoreStats } from "@/lib/games";
import { Countdown } from "./daily-game";
import { loadSaved, saveDay, ShareResult, Squares, StatsGrid } from "./game-parts";

const KEY = "tl-quotes-v1";
type Saved = { picks: string[]; score?: number };
const noop = () => () => {};

export function QuoteGame() {
  const day = useSyncExternalStore(noop, () => localDayNumber(new Date()), () => null);
  const [state, setState] = useState<QuoteGameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reveal, setReveal] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (day === null) return;
    const picks = loadSaved<Saved>(KEY)[day]?.picks ?? [];
    startTransition(async () => {
      const res = await playQuotes(day, picks);
      if (!res.ok) return setError(res.error);
      setState(res.state);
    });
  }, [day]);

  function pick(slug: string) {
    if (day === null || !state || state.done || reveal !== null) return;
    const picks = [...state.results.map((r) => r.pick), slug];
    startTransition(async () => {
      const res = await playQuotes(day, picks);
      if (!res.ok) return void toast.error(res.error);
      const score = res.state.done ? res.state.results.filter((r) => r.correct).length : undefined;
      saveDay<Saved>(KEY, day, { picks, ...(score !== undefined ? { score } : {}) });
      setState(res.state);
      setReveal(picks.length - 1);
    });
  }

  /** Moves on from a revealed answer; a strong final score gets confetti. */
  function finishReveal(current: QuoteGameState) {
    const last = current.done && reveal === current.rounds.length - 1;
    if (last && current.results.filter((r) => r.correct).length >= current.rounds.length - 1) celebrate();
    setReveal(null);
  }

  if (error) return <p className="glass rounded-3xl p-6 text-muted">{error}</p>;
  if (!state || day === null) {
    return (
      <div className="glass grid h-80 place-items-center rounded-[28px]">
        <LoaderCircle className="size-6 animate-spin text-muted" />
      </div>
    );
  }

  const index = reveal ?? state.results.length;
  if (state.done && reveal === null) return <Summary day={day} state={state} />;

  const round = state.rounds[index]!;
  const result = reveal !== null ? state.results[reveal] : undefined;
  return (
    <motion.div key={index} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-[28px] p-6 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
          Quote {index + 1} of {state.rounds.length}
        </p>
        <Squares marks={state.results.map((r) => r.correct)} total={state.rounds.length} />
      </div>
      <blockquote className="mt-6 flex gap-3 font-display text-[clamp(1.25rem,3vw,1.8rem)] leading-snug">
        <Quote className="mt-1 size-6 shrink-0 text-lime" aria-hidden />
        <span>{round.quote}</span>
      </blockquote>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {round.options.map((o) => {
          const isAnswer = result?.answer === o.slug;
          const isWrongPick = result && !result.correct && result.pick === o.slug;
          return (
            <button
              key={o.slug}
              type="button"
              disabled={pending || Boolean(result)}
              onClick={() => pick(o.slug)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left font-medium transition",
                !result && "border-line hover:border-violet/60 hover:bg-surface-2 disabled:opacity-60",
                isAnswer && "border-lime bg-lime/15",
                isWrongPick && "animate-shake border-danger/60 bg-danger/10",
                result && !isAnswer && !isWrongPick && "border-line opacity-50",
              )}
            >
              {o.name}
              {isAnswer && <Check className="size-4 text-lime" />}
              {isWrongPick && <X className="size-4 text-danger" />}
            </button>
          );
        })}
      </div>
      {result && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          <p>
            {result.correct ? (
              <span className="font-medium text-lime">Right!</span>
            ) : (
              <>
                It was{" "}
                <Link href={`/legends/${result.answer}`} className="font-medium underline-offset-4 hover:underline">
                  {round.options.find((o) => o.slug === result.answer)?.name}
                </Link>
                .
              </>
            )}
          </p>
          <Button type="button" onClick={() => finishReveal(state)} autoFocus>
            {state.done && reveal === state.rounds.length - 1 ? "See your score" : "Next quote"} <ArrowRight />
          </Button>
        </div>
      )}
    </motion.div>
  );
}

function Summary({ day, state }: { day: number; state: QuoteGameState }) {
  const marks = state.results.map((r) => r.correct);
  const score = marks.filter(Boolean).length;
  const total = state.rounds.length;
  const stats = useMemo(() => {
    const history: Record<number, number> = {};
    for (const [d, v] of Object.entries(loadSaved<Saved>(KEY))) if (v.score !== undefined) history[Number(d)] = v.score;
    return scoreStats(history, day, total);
  }, [day, total]);

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className={cn("rounded-3xl border p-5", score >= total - 1 ? "border-lime/50 bg-lime/10" : "border-line bg-surface-2/60")}>
        <p className="flex items-center gap-2 font-display text-xl font-semibold">
          {score === total && <Trophy className="size-5 text-lime" />} {score}/{total} {score === total ? "· Perfect!" : ""}
        </p>
        <div className="mt-3">
          <Squares marks={marks} total={total} />
        </div>
        <div className="mt-4">
          <ShareResult text={() => quoteShareText(day, marks, `${window.location.origin}/play/quotes`)} />
        </div>
      </div>
      <ol className="glass divide-y divide-line rounded-3xl px-5">
        {state.rounds.map((round, i) => {
          const r = state.results[i]!;
          const name = round.options.find((o) => o.slug === r.answer)?.name;
          return (
            <li key={i} className="flex gap-3 py-4">
              {r.correct ? <Check className="mt-0.5 size-4 shrink-0 text-lime" /> : <X className="mt-0.5 size-4 shrink-0 text-danger" />}
              <div className="min-w-0">
                <p className="line-clamp-2 text-sm text-muted">“{round.quote}”</p>
                <Link href={`/legends/${r.answer}`} className="text-sm font-medium underline-offset-4 hover:underline">
                  {name}
                </Link>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="glass rounded-3xl p-5">
        <StatsGrid
          items={[
            ["Played", stats.played],
            ["Average", stats.average],
            ["Perfect", stats.perfect],
            ["Streak", stats.current],
          ]}
        />
        <Countdown label="New quotes in" />
      </div>
    </motion.div>
  );
}
