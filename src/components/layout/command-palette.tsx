"use client";

import { Command } from "cmdk";
import { ArrowDownUp, ArrowUpRight, BookOpen, Clock, Compass, Gamepad2, Globe2, HandHelping, Layers, Library, Milestone, Moon, Plus, Quote, Route, Scale, Search, Sun, UserRound, Waypoints } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useState } from "react";
import { portrait } from "@/lib/images/url";
import type { SearchEntry } from "@/lib/types";

const EVENT = "tl:open-command-palette";
export const openCommandPalette = () => window.dispatchEvent(new Event(EVENT));

const itemClass =
  "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-fg outline-none data-[selected=true]:bg-surface-2";

export function CommandPalette({ username }: { username: string | null }) {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open || entries) return;
    fetch("/api/search")
      .then((r) => (r.ok ? r.json() : []))
      .then(setEntries)
      .catch(() => setEntries([]));
  }, [open, entries]);

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router],
  );

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label="Search Tech Legends"
      overlayClassName="fixed inset-0 z-[90] bg-black/50 backdrop-blur-sm"
      contentClassName="glass fixed left-1/2 top-[12vh] z-[91] w-[calc(100vw-1.5rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-3xl !bg-glass-strong shadow-2xl"
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search className="size-5 text-muted" />
        <Command.Input
          value={query}
          onValueChange={setQuery}
          autoFocus
          placeholder="Search legends, fields, pages…"
          className="h-14 w-full bg-transparent text-base text-fg outline-none placeholder:text-muted"
        />
        <kbd className="hidden rounded-md border border-line px-1.5 py-0.5 font-mono text-[11px] text-muted sm:block">esc</kbd>
      </div>
      <Command.List data-lenis-prevent className="max-h-[min(60vh,440px)] overflow-y-auto overscroll-contain p-2">
        <Command.Empty className="px-3 py-10 text-center text-sm text-muted">No names match. Try searching biographies.</Command.Empty>
        {query.trim().length >= 2 && (
          <Command.Item
            forceMount
            value={`search biographies ${query}`}
            onSelect={() => go(`/legends?q=${encodeURIComponent(query.trim())}`)}
            className={itemClass}
          >
            <BookOpen className="size-4 text-muted" />
            <span className="min-w-0 flex-1 truncate">
              Search biographies for <span className="font-medium">“{query.trim()}”</span>
            </span>
            <ArrowUpRight className="size-4 text-muted" />
          </Command.Item>
        )}
        {entries === null && <div className="px-3 py-6 text-center text-sm text-muted">Loading legends…</div>}
        {entries && entries.length > 0 && (
          <Command.Group heading="Legends" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-muted">
            {entries.map((e) => (
              <Command.Item
                key={e.slug}
                value={`${e.name} ${e.knownFor} ${e.year ?? ""}`}
                onSelect={() => go(`/legends/${e.slug}`)}
                className={itemClass}
              >
                <span className="relative size-9 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                  {e.image && <Image src={portrait(e.image, "1:1")} alt="" fill sizes="36px" className="object-cover" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{e.name}</span>
                  <span className="block truncate text-xs text-muted">{e.knownFor || "Tech legend"}</span>
                </span>
                {e.year && <span className="font-mono text-xs text-muted">{e.year}</span>}
              </Command.Item>
            ))}
          </Command.Group>
        )}
        <Command.Group heading="Go to" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-muted">
          <Command.Item onSelect={() => go("/legends")} className={itemClass}>
            <Compass className="size-4 text-muted" /> Explore all legends <ArrowUpRight className="ml-auto size-4 text-muted" />
          </Command.Item>
          <Command.Item onSelect={() => go("/fields")} className={itemClass}>
            <Layers className="size-4 text-muted" /> Browse by field <ArrowUpRight className="ml-auto size-4 text-muted" />
          </Command.Item>
          <Command.Item onSelect={() => go("/timeline")} className={itemClass}>
            <Clock className="size-4 text-muted" /> Timeline <ArrowUpRight className="ml-auto size-4 text-muted" />
          </Command.Item>
          <Command.Item onSelect={() => go("/map")} className={itemClass}>
            <Globe2 className="size-4 text-muted" /> Birthplace map <ArrowUpRight className="ml-auto size-4 text-muted" />
          </Command.Item>
          <Command.Item onSelect={() => go("/milestones")} className={itemClass}>
            <Milestone className="size-4 text-muted" /> Milestones <ArrowUpRight className="ml-auto size-4 text-muted" />
          </Command.Item>
          <Command.Item onSelect={() => go("/connections")} className={itemClass}>
            <Waypoints className="size-4 text-muted" /> Connections <ArrowUpRight className="ml-auto size-4 text-muted" />
          </Command.Item>
          <Command.Item onSelect={() => go("/collections")} className={itemClass}>
            <Library className="size-4 text-muted" /> Collections <ArrowUpRight className="ml-auto size-4 text-muted" />
          </Command.Item>
          <Command.Item onSelect={() => go("/compare")} className={itemClass}>
            <Scale className="size-4 text-muted" /> Compare two legends <ArrowUpRight className="ml-auto size-4 text-muted" />
          </Command.Item>
          <Command.Item onSelect={() => go("/degrees")} className={itemClass}>
            <Route className="size-4 text-muted" /> Six degrees: how two legends connect <ArrowUpRight className="ml-auto size-4 text-muted" />
          </Command.Item>
          <Command.Item onSelect={() => go("/help-wanted")} className={itemClass}>
            <HandHelping className="size-4 text-muted" /> Help wanted: legends missing facts <ArrowUpRight className="ml-auto size-4 text-muted" />
          </Command.Item>
          <Command.Item onSelect={() => go("/legends/new")} className={itemClass}>
            <Plus className="size-4 text-muted" /> Add a legend <ArrowUpRight className="ml-auto size-4 text-muted" />
          </Command.Item>
          <Command.Item onSelect={() => go("/play")} className={itemClass}>
            <Gamepad2 className="size-4 text-muted" /> Daily game: guess the legend <ArrowUpRight className="ml-auto size-4 text-muted" />
          </Command.Item>
          <Command.Item onSelect={() => go("/play/quotes")} className={itemClass}>
            <Quote className="size-4 text-muted" /> Daily game: who said it? <ArrowUpRight className="ml-auto size-4 text-muted" />
          </Command.Item>
          <Command.Item onSelect={() => go("/play/order")} className={itemClass}>
            <ArrowDownUp className="size-4 text-muted" /> Daily game: birth order <ArrowUpRight className="ml-auto size-4 text-muted" />
          </Command.Item>
          <Command.Item onSelect={() => go(username ? `/u/${username}` : "/login")} className={itemClass}>
            <UserRound className="size-4 text-muted" /> {username ? "Your profile" : "Sign in"}
            <ArrowUpRight className="ml-auto size-4 text-muted" />
          </Command.Item>
          <Command.Item
            onSelect={() => {
              setTheme(resolvedTheme === "light" ? "dark" : "light");
              setOpen(false);
            }}
            className={itemClass}
          >
            {resolvedTheme === "light" ? <Moon className="size-4 text-muted" /> : <Sun className="size-4 text-muted" />}
            Switch to {resolvedTheme === "light" ? "dark" : "light"} theme
          </Command.Item>
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
