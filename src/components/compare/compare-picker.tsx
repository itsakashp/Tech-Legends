"use client";

import { ArrowLeftRight, Scale } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { pairSlug } from "@/lib/compare";
import { cn } from "@/lib/cn";
import type { SearchEntry } from "@/lib/types";

function LegendInput({
  label,
  index,
  value,
  exclude,
  onChange,
}: {
  label: string;
  index: SearchEntry[];
  value: SearchEntry | null;
  exclude: string | undefined;
  onChange: (entry: SearchEntry | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? index.filter((e) => e.slug !== exclude && e.name.toLowerCase().includes(q)).slice(0, 6) : [];
  }, [index, query, exclude]);

  return (
    <div className="relative min-w-0 flex-1">
      <label className="mb-1.5 block text-sm font-medium">{label}</label>
      <input
        value={value && !open ? value.name : query}
        onFocus={() => {
          setOpen(true);
          setQuery("");
        }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => {
          setQuery(e.target.value);
          onChange(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && matches[0]) {
            e.preventDefault();
            onChange(matches[0]);
            setOpen(false);
            e.currentTarget.blur();
          }
        }}
        placeholder="Type a name"
        className={cn(
          "h-12 w-full rounded-2xl border bg-surface/60 px-4 outline-none transition focus:border-violet",
          value ? "border-violet/60" : "border-line",
        )}
      />
      {open && matches.length > 0 && (
        <ul className="glass absolute inset-x-0 top-[calc(100%+6px)] z-20 overflow-hidden rounded-2xl !bg-glass-strong shadow-xl">
          {matches.map((m) => (
            <li key={m.slug}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(m);
                  setOpen(false);
                }}
                className="flex w-full justify-between gap-3 px-4 py-2.5 text-left text-sm hover:bg-surface-2"
              >
                <span className="font-medium">{m.name}</span>
                {m.year && <span className="font-mono text-xs text-muted">{m.year}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Two name fields and a Compare button. */
export function ComparePicker({ initialA, initialB }: { initialA?: string; initialB?: string }) {
  const router = useRouter();
  const [index, setIndex] = useState<SearchEntry[]>([]);
  const [a, setA] = useState<SearchEntry | null>(null);
  const [b, setB] = useState<SearchEntry | null>(null);

  useEffect(() => {
    fetch("/api/search")
      .then((r) => r.json())
      .then((entries: SearchEntry[]) => {
        setIndex(entries);
        setA((cur) => cur ?? entries.find((e) => e.slug === initialA) ?? null);
        setB((cur) => cur ?? entries.find((e) => e.slug === initialB) ?? null);
      })
      .catch(() => {});
  }, [initialA, initialB]);

  return (
    <form
      className="glass flex flex-col gap-4 rounded-[28px] p-5 sm:flex-row sm:items-end sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (a && b) router.push(`/compare/${pairSlug(a.slug, b.slug)}`);
      }}
    >
      <LegendInput label="First legend" index={index} value={a} exclude={b?.slug} onChange={setA} />
      <button
        type="button"
        onClick={() => {
          setA(b);
          setB(a);
        }}
        className="grid size-12 shrink-0 place-items-center self-center rounded-full border border-line text-muted transition hover:text-fg sm:self-end"
        aria-label="Swap"
      >
        <ArrowLeftRight className="size-4" />
      </button>
      <LegendInput label="Second legend" index={index} value={b} exclude={a?.slug} onChange={setB} />
      <Button type="submit" size="lg" disabled={!a || !b} className="shrink-0">
        <Scale /> Compare
      </Button>
    </form>
  );
}
