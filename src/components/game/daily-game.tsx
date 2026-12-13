"use client";

import { ArrowUpRight, Check, Copy, Flame, LoaderCircle, Lock, Send, Share2, SkipForward, Trophy } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { playDaily, type GameState } from "@/actions/daily-game";
import { celebrate } from "@/components/motion/confetti";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { gameStats, localDayNumber, MAX_GUESSES, shareText, type GuessResult, type PlayedDay } from "@/lib/daily-game";
import { lifespanLabel } from "@/lib/format";
import type { SearchEntry } from "@/lib/types";

const STORAGE_KEY = "tl-daily-v1";
type Saved = Record<number, { guesses: string[]; result?: PlayedDay["result"] }>;

function load(): Saved {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Saved;
  } catch {
    return {};
  }
}

function save(day: number, guesses: string[], result?: PlayedDay["result"]) {
  try {
    const all = load();
    all[day] = { guesses, ...(result ? { result } : {}) };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Private mode or storage blocked: the game still works, progress just isn't kept.
  }
}

const noop = () => () => {};

const RESULT_STYLE: Record<GuessResult, string> = {
  hit: "border-lime bg-lime/20",
  miss: "border-danger/60 bg-danger/15",
  skip: "border-line bg-surface-2",
};

export function DailyGame() {
  // The puzzle follows the visitor's own calendar day, so it's only known in the browser.
  const day = useSyncExternalStore(noop, () => localDayNumber(new Date()), () => null);
  const [state, setState] = useState<GameState | null>(null);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState<SearchEntry[]>([]);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    fetch("/api/search")
      .then((r) => r.json())
      .then(setIndex)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (day === null) return;
    const saved = load()[day]?.guesses ?? [];
    startTransition(async () => {
      const res = await playDaily(day, saved);
      if (!res.ok) return setError(res.error);
      setGuesses(saved.slice(0, res.state.results.length));
      setState(res.state);
    });
  }, [day]);

  const names = useMemo(() => new Map(index.map((e) => [e.slug, e.name])), [index]);

  function submit(slug: string) {
    if (day === null || !state || state.status !== "playing") return;
    const next = [...guesses, slug];
    startTransition(async () => {
      const res = await playDaily(day, next);
      if (!res.ok) return void toast.error(res.error);
      setGuesses(next);
      setState(res.state);
      save(day, next, res.state.status === "playing" ? undefined : res.state.status);
      if (res.state.status === "won") {
        toast.success("You got it!");
        celebrate();
      }
      else if (res.state.results.at(-1) === "miss") toast(`Not ${names.get(slug) ?? "them"}. Here's another clue.`);
    });
  }

  if (error) return <p className="glass rounded-[28px] p-6 text-muted">{error}</p>;
  if (day === null || !state) {
    return (
      <div className="glass grid min-h-80 place-items-center rounded-[28px]">
        <LoaderCircle className="size-6 animate-spin text-muted" />
      </div>
    );
  }

  const over = state.status !== "playing";
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="space-y-4">
        <div className="glass relative aspect-square overflow-hidden rounded-[32px]">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={state.image}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="absolute inset-0"
            >
              <Image
                src={state.image}
                alt={over && state.answer ? state.answer.name : "Mystery legend, pixelated"}
                fill
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="object-cover"
                style={state.cssBlur ? { filter: `blur(${state.cssBlur}px)` } : undefined}
                priority
              />
            </motion.div>
          </AnimatePresence>
          {!over && (
            <p className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-white">
              Gets sharper with every guess
            </p>
          )}
        </div>
        <ol className="grid grid-cols-6 gap-2" aria-label="Your guesses">
          {Array.from({ length: MAX_GUESSES }, (_, i) => {
            const r = state.results[i];
            return (
              <li
                key={i}
                className={cn("grid h-11 place-items-center rounded-xl border text-xs", r ? RESULT_STYLE[r] : "border-dashed border-line")}
                title={r ? (r === "skip" ? "Skipped" : names.get(guesses[i]!) ?? guesses[i]) : `Guess ${i + 1}`}
              >
                <span className="sr-only">
                  Guess {i + 1}: {r ? (r === "skip" ? "skipped" : `${names.get(guesses[i]!) ?? guesses[i]}, ${r === "hit" ? "correct" : "wrong"}`) : "not used"}
                </span>
                <span aria-hidden className="font-mono text-muted">
                  {r === "hit" ? "✓" : r === "miss" ? "✗" : r === "skip" ? "–" : i + 1}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="space-y-5">
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {state.clues.map((clue, i) => (
              <motion.li
                key={clue.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass rounded-3xl p-4"
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-lime">
                  Clue {i + 1} · {clue.label}
                </p>
                <p className="mt-1.5 leading-relaxed">{clue.text}</p>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        {over ? (
          <Result day={day} state={state} />
        ) : (
          <>
            <GuessBox
              index={index}
              exclude={guesses}
              pending={pending}
              remaining={MAX_GUESSES - state.results.length}
              onGuess={submit}
              onSkip={() => submit("")}
            />
            <ul className="space-y-3">
              {Array.from({ length: Math.max(0, 5 - state.clues.length) }, (_, i) => (
                <li key={i} className="flex items-center gap-2 rounded-3xl border border-dashed border-line p-4 text-sm text-muted">
                  <Lock className="size-4 shrink-0" /> Clue {state.clues.length + i + 1} unlocks after a wrong guess or a skip
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

function GuessBox({
  index,
  exclude,
  pending,
  remaining,
  onGuess,
  onSkip,
}: {
  index: SearchEntry[];
  exclude: string[];
  pending: boolean;
  remaining: number;
  onGuess: (slug: string) => void;
  onSkip: () => void;
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return index.filter((e) => !exclude.includes(e.slug) && e.name.toLowerCase().includes(q)).slice(0, 6);
  }, [index, exclude, query]);

  function choose(entry: SearchEntry | undefined) {
    if (!entry || pending) return;
    setQuery("");
    setActive(0);
    onGuess(entry.slug);
  }

  return (
    <div className="glass space-y-3 rounded-3xl p-4">
      <div className="relative">
        <label htmlFor="daily-guess" className="sr-only">
          Who is it?
        </label>
        <input
          id="daily-guess"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, matches.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              choose(matches[active]);
            }
          }}
          placeholder="Who is it? Start typing a name"
          autoComplete="off"
          role="combobox"
          aria-expanded={matches.length > 0}
          aria-controls="daily-guess-options"
          aria-activedescendant={matches[active] ? `daily-option-${matches[active].slug}` : undefined}
          className="h-12 w-full rounded-2xl border border-line bg-surface/60 px-4 outline-none transition focus:border-violet"
          disabled={pending}
        />
        {matches.length > 0 && (
          <ul id="daily-guess-options" role="listbox" className="glass absolute inset-x-0 bottom-14 z-20 overflow-hidden rounded-2xl !bg-glass-strong shadow-xl">
            {matches.map((m, i) => (
              <li key={m.slug} id={`daily-option-${m.slug}`} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(m)}
                  className={cn("flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left text-sm", i === active && "bg-surface-2")}
                >
                  <span className="font-medium">{m.name}</span>
                  {m.year && <span className="font-mono text-xs text-muted">{m.year}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {remaining} {remaining === 1 ? "guess" : "guesses"} left
        </p>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onSkip} disabled={pending}>
            <SkipForward /> Skip
          </Button>
          <Button type="button" size="sm" onClick={() => choose(matches[active])} disabled={pending || matches.length === 0}>
            {pending ? <LoaderCircle className="animate-spin" /> : <Send />} Guess
          </Button>
        </div>
      </div>
    </div>
  );
}

function Result({ day, state }: { day: number; state: GameState }) {
  const won = state.status === "won";
  const answer = state.answer!;
  const [copied, setCopied] = useState(false);
  const history = useMemo(() => {
    const all = load();
    const played: Record<number, PlayedDay> = {};
    for (const [d, v] of Object.entries(all)) if (v.result) played[Number(d)] = { result: v.result, guesses: v.guesses.length };
    return played;
  }, []);
  const stats = gameStats(history, day);
  const max = Math.max(1, ...stats.distribution);

  async function share() {
    const text = shareText(day, state.results, `${window.location.origin}/play`);
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Result copied. Paste it anywhere.");
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className={cn("rounded-3xl border p-5", won ? "border-lime/50 bg-lime/10" : "border-line bg-surface-2/60")}>
        <p className="flex items-center gap-2 font-display text-xl font-semibold">
          {won ? <Trophy className="size-5 text-lime" /> : null}
          {won ? `Solved in ${state.results.length}/${MAX_GUESSES}` : "Not this time"}
        </p>
        <p className="mt-2">
          It was{" "}
          <Link href={`/legends/${answer.slug}`} className="font-semibold underline-offset-4 hover:underline">
            {answer.name}
          </Link>{" "}
          <span className="font-mono text-sm text-muted">({lifespanLabel(answer.born, answer.died)})</span>
        </p>
        {answer.knownFor && <p className="mt-1 text-sm text-muted">{answer.knownFor}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" onClick={share}>
            {copied ? <Check /> : typeof navigator !== "undefined" && "share" in navigator ? <Share2 /> : <Copy />} Share result
          </Button>
          <Button asChild variant="secondary">
            <Link href={`/legends/${answer.slug}`}>
              Read their story <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </div>

      <div className="glass rounded-3xl p-5">
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            ["Played", stats.played],
            ["Win %", stats.played ? Math.round((stats.wins / stats.played) * 100) : 0],
            ["Streak", stats.current],
            ["Best", stats.best],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="font-display text-2xl font-bold">{value}</p>
              <p className="text-xs text-muted">{label}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 space-y-1.5" aria-label="Guess distribution">
          {stats.distribution.map((count, i) => (
            <div key={i} className="flex items-center gap-2 text-xs">
              <span className="w-3 font-mono text-muted">{i + 1}</span>
              <div
                className={cn(
                  "h-5 min-w-7 rounded-md px-2 text-right font-mono leading-5",
                  won && state.results.length === i + 1 ? "bg-lime text-primary-fg" : "bg-surface-2",
                )}
                style={{ width: `${Math.max(8, (count / max) * 100)}%` }}
              >
                {count}
              </div>
            </div>
          ))}
        </div>
        <Countdown />
      </div>
    </motion.div>
  );
}

export function Countdown({ label = "Next legend in" }: { label?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const left = Math.max(0, midnight.getTime() - now);
  const h = Math.floor(left / 3_600_000);
  const m = Math.floor((left % 3_600_000) / 60_000);
  const s = Math.floor((left % 60_000) / 1000);
  return (
    <p className="mt-5 flex items-center justify-center gap-2 border-t border-line pt-4 text-sm text-muted">
      <Flame className="size-4 text-lime" /> {label}{" "}
      <span className="font-mono text-fg" suppressHydrationWarning>
        {String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
      </span>
    </p>
  );
}
