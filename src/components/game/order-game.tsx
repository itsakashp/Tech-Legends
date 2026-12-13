"use client";

import { ArrowDown, ArrowUp, Check, GripVertical, LoaderCircle, Trophy, X } from "lucide-react";
import { motion, Reorder, useDragControls } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { playOrder, type OrderGameState } from "@/actions/games";
import { PortraitFallback } from "@/components/legends/legend-card";
import { celebrate } from "@/components/motion/confetti";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { localDayNumber } from "@/lib/daily-game";
import { orderShareText, scoreStats } from "@/lib/games";
import { portrait } from "@/lib/images/url";
import { Countdown } from "./daily-game";
import { loadSaved, saveDay, ShareResult, Squares, StatsGrid } from "./game-parts";

const KEY = "tl-order-v1";
type Saved = { guess: string[]; score: number };
type Person = OrderGameState["people"][number];
const noop = () => () => {};

function Face({ person }: { person: Person }) {
  return (
    <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-surface-2">
      {person.image ? (
        <Image src={portrait(person.image, "1:1")} alt="" fill sizes="48px" className="object-cover" />
      ) : (
        <PortraitFallback name={person.name} className="[&_span]:text-base" />
      )}
    </span>
  );
}

function Row({ person, index, count, move }: { person: Person; index: number; count: number; move: (from: number, to: number) => void }) {
  const controls = useDragControls();
  return (
    <Reorder.Item value={person.slug} dragListener={false} dragControls={controls} className="glass flex items-center gap-3 rounded-2xl p-2.5 pr-3">
      <button
        type="button"
        onPointerDown={(e) => controls.start(e)}
        className="grid h-12 w-7 shrink-0 cursor-grab touch-none place-items-center text-muted active:cursor-grabbing"
        aria-label={`Drag ${person.name}`}
      >
        <GripVertical className="size-4" />
      </button>
      <Face person={person} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{person.name}</span>
        <span className="block truncate text-sm text-muted">{person.knownFor}</span>
      </span>
      <span className="flex shrink-0 flex-col gap-1">
        <button type="button" disabled={index === 0} onClick={() => move(index, index - 1)} className="rounded-lg p-1 text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-30" aria-label={`Move ${person.name} earlier`}>
          <ArrowUp className="size-4" />
        </button>
        <button type="button" disabled={index === count - 1} onClick={() => move(index, index + 1)} className="rounded-lg p-1 text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-30" aria-label={`Move ${person.name} later`}>
          <ArrowDown className="size-4" />
        </button>
      </span>
    </Reorder.Item>
  );
}

export function OrderGame() {
  const day = useSyncExternalStore(noop, () => localDayNumber(new Date()), () => null);
  const [state, setState] = useState<OrderGameState | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (day === null) return;
    const saved = loadSaved<Saved>(KEY)[day];
    startTransition(async () => {
      const res = await playOrder(day, saved?.guess ?? null);
      if (!res.ok) return setError(res.error);
      setState(res.state);
      setOrder(saved?.guess ?? res.state.people.map((p) => p.slug));
    });
  }, [day]);

  const bySlug = useMemo(() => new Map((state?.people ?? []).map((p) => [p.slug, p])), [state]);

  function move(from: number, to: number) {
    setOrder((cur) => {
      const next = [...cur];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item!);
      return next;
    });
  }

  function check() {
    if (day === null) return;
    startTransition(async () => {
      const res = await playOrder(day, order);
      if (!res.ok) return void toast.error(res.error);
      const marks = res.state.result!.marks;
      saveDay<Saved>(KEY, day, { guess: order, score: marks.filter(Boolean).length });
      setState(res.state);
      if (marks.every(Boolean)) celebrate();
    });
  }

  if (error) return <p className="glass rounded-3xl p-6 text-muted">{error}</p>;
  if (!state || day === null) {
    return (
      <div className="glass grid h-80 place-items-center rounded-[28px]">
        <LoaderCircle className="size-6 animate-spin text-muted" />
      </div>
    );
  }
  if (state.result) return <Result day={day} state={state} bySlug={bySlug} />;

  return (
    <div className="space-y-4">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">Born first</p>
      <Reorder.Group axis="y" values={order} onReorder={setOrder} className="space-y-2.5">
        {order.map((slug, i) => (
          <Row key={slug} person={bySlug.get(slug)!} index={i} count={order.length} move={move} />
        ))}
      </Reorder.Group>
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">Born last</p>
      <Button type="button" size="lg" className="w-full" onClick={check} disabled={pending}>
        {pending ? <LoaderCircle className="animate-spin" /> : <Check />} Check my order
      </Button>
    </div>
  );
}

function Result({ day, state, bySlug }: { day: number; state: OrderGameState; bySlug: Map<string, Person> }) {
  const result = state.result!;
  const score = result.marks.filter(Boolean).length;
  const total = result.marks.length;
  const stats = useMemo(() => {
    const history: Record<number, number> = {};
    for (const [d, v] of Object.entries(loadSaved<Saved>(KEY))) if (typeof v.score === "number") history[Number(d)] = v.score;
    return scoreStats(history, day, total);
  }, [day, total]);

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className={cn("rounded-3xl border p-5", score === total ? "border-lime/50 bg-lime/10" : "border-line bg-surface-2/60")}>
        <p className="flex items-center gap-2 font-display text-xl font-semibold">
          {score === total && <Trophy className="size-5 text-lime" />} {score}/{total} in the right place
        </p>
        <div className="mt-3">
          <Squares marks={result.marks} total={total} />
        </div>
        <div className="mt-4">
          <ShareResult text={() => orderShareText(day, result.marks, `${window.location.origin}/play/order`)} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { title: "Your order", list: result.order, marked: true },
          { title: "Correct order", list: result.correct, marked: false },
        ].map(({ title, list, marked }) => (
          <div key={title} className="glass rounded-3xl p-4">
            <h2 className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-muted">{title}</h2>
            <ol className="space-y-2">
              {list.map((slug, i) => {
                const p = bySlug.get(slug)!;
                return (
                  <li key={slug} className="flex items-center gap-3">
                    <Face person={p} />
                    <Link href={`/legends/${slug}`} className="min-w-0 flex-1 truncate font-medium underline-offset-4 hover:underline">
                      {p.name}
                    </Link>
                    <span className="font-mono text-sm text-muted">{result.years[slug]}</span>
                    {marked && (result.marks[i] ? <Check className="size-4 text-lime" /> : <X className="size-4 text-danger" />)}
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
      <div className="glass rounded-3xl p-5">
        <StatsGrid
          items={[
            ["Played", stats.played],
            ["Average", stats.average],
            ["Perfect", stats.perfect],
            ["Streak", stats.current],
          ]}
        />
        <Countdown label="New legends in" />
      </div>
    </motion.div>
  );
}
