"use client";

import { Check, Copy, Gamepad2, Quote, Share2, ArrowDownUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

/** Shares a result with the system share sheet, or copies it. */
export function ShareResult({ text }: { text: () => string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const value = text();
    if (navigator.share) {
      try {
        await navigator.share({ text: value });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    await navigator.clipboard.writeText(value);
    setCopied(true);
    toast.success("Result copied. Paste it anywhere.");
    setTimeout(() => setCopied(false), 1800);
  }
  return (
    <Button type="button" onClick={share}>
      {copied ? <Check /> : typeof navigator !== "undefined" && "share" in navigator ? <Share2 /> : <Copy />} Share result
    </Button>
  );
}

export function StatsGrid({ items }: { items: [string, number | string][] }) {
  return (
    <div className="grid grid-cols-4 gap-2 text-center">
      {items.map(([label, value]) => (
        <div key={label}>
          <p className="font-display text-2xl font-bold">{value}</p>
          <p className="text-xs text-muted">{label}</p>
        </div>
      ))}
    </div>
  );
}

export function Squares({ marks, total }: { marks: boolean[]; total: number }) {
  return (
    <div className="flex gap-1.5" aria-label={`${marks.filter(Boolean).length} of ${total} right so far`}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={cn(
            "size-3 rounded-sm border",
            i >= marks.length ? "border-line" : marks[i] ? "border-lime bg-lime" : "border-danger/70 bg-danger/60",
          )}
        />
      ))}
    </div>
  );
}

export function loadSaved<T>(key: string): Record<number, T> {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "{}") as Record<number, T>;
  } catch {
    return {};
  }
}

export function saveDay<T>(key: string, day: number, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...loadSaved<T>(key), [day]: value }));
  } catch {
    // Private mode or storage blocked: the game still works, progress just isn't kept.
  }
}

const GAMES = [
  { id: "guess", href: "/play", label: "Guess the legend", Icon: Gamepad2 },
  { id: "quotes", href: "/play/quotes", label: "Who said it?", Icon: Quote },
  { id: "order", href: "/play/order", label: "Birth order", Icon: ArrowDownUp },
] as const;

export function GamesNav({ current }: { current: (typeof GAMES)[number]["id"] }) {
  return (
    <nav aria-label="Daily games" className="flex flex-wrap gap-2">
      {GAMES.map(({ id, href, label, Icon }) => (
        <Link
          key={id}
          href={href}
          aria-current={id === current ? "page" : undefined}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition",
            id === current ? "border-lime/60 bg-lime/10 text-fg" : "border-line text-muted hover:text-fg",
          )}
        >
          <Icon className="size-4" /> {label}
        </Link>
      ))}
    </nav>
  );
}
