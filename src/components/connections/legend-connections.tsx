"use client";

import { LoaderCircle, Plus, Waypoints, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { addConnection, removeConnection } from "@/actions/connections";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { NOTE_CHARS, RELATIONS, type ConnectionKind, type LegendConnection, type RelationId } from "@/lib/connections";
import { portrait } from "@/lib/images/url";
import type { SearchEntry } from "@/lib/types";
import type { GraphNode } from "@/lib/connection-queries";

export const KIND_TEXT: Record<ConnectionKind, string> = {
  influenced: "text-violet",
  mentored: "text-lime",
  collaborated: "text-cyan",
  cofounded: "text-amber",
};

type Group = { label: string; kind: ConnectionKind; items: LegendConnection<GraphNode>[] };

export function LegendConnections({
  legend,
  groups,
  removable,
  signedIn,
  loginHref,
}: {
  legend: { id: string; slug: string; name: string };
  groups: Group[];
  removable: string[];
  signedIn: boolean;
  loginHref: string;
}) {
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const visible = groups
    .map((g) => ({ ...g, items: g.items.filter((i) => !hidden.has(i.id)) }))
    .filter((g) => g.items.length > 0);

  function remove(id: string) {
    startTransition(async () => {
      const res = await removeConnection(id);
      if (res.ok) {
        setHidden((prev) => new Set(prev).add(id));
        toast.success(res.message ?? "Removed");
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <section aria-labelledby="connections-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="connections-heading" className="flex items-center gap-3 font-display text-2xl font-semibold">
          <Waypoints className="size-6 text-violet" /> Connections
        </h2>
        <div className="flex items-center gap-2">
          {visible.length > 0 && (
            <Button asChild variant="ghost" size="sm">
              <Link href={`/connections?focus=${legend.slug}`}>See the graph</Link>
            </Button>
          )}
          {signedIn ? (
            <AddConnection legend={legend} />
          ) : (
            <Button asChild variant="outline" size="sm">
              <Link href={loginHref}>
                <Plus /> Add
              </Link>
            </Button>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="glass rounded-3xl p-5 text-sm text-muted">
          No connections yet. Who influenced {legend.name}, or who did they work with?
        </p>
      ) : (
        <div className="space-y-6">
          {visible.map((group) => (
            <div key={group.label}>
              <h3 className={cn("mb-3 font-mono text-xs uppercase tracking-[0.2em]", KIND_TEXT[group.kind])}>{group.label}</h3>
              <ul className="grid gap-3 sm:grid-cols-2">
                {group.items.map((item) => (
                  <li key={item.id} className="glass relative flex gap-3 rounded-3xl p-3 pr-10">
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-2xl bg-surface-2">
                      {item.other.image && (
                        <Image src={portrait(item.other.image, "1:1")} alt="" fill sizes="48px" className="object-cover" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/legends/${item.other.slug}`}
                        className="font-medium underline-offset-4 after:absolute after:inset-0 after:rounded-3xl hover:underline"
                      >
                        {item.other.name}
                      </Link>
                      {item.note && <p className="mt-0.5 text-sm leading-snug text-muted">{item.note}</p>}
                    </div>
                    {removable.includes(item.id) && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => remove(item.id)}
                        className="absolute right-2 top-2 z-10 grid size-8 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-danger"
                        aria-label={`Remove connection to ${item.other.name}`}
                      >
                        <X className="size-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function AddConnection({ legend }: { legend: { id: string; slug: string; name: string } }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const [query, setQuery] = useState("");
  const [other, setOther] = useState<SearchEntry | null>(null);
  const [relation, setRelation] = useState<RelationId | "">("");
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open || index) return;
    fetch("/api/search")
      .then((r) => r.json())
      .then((entries: SearchEntry[]) => setIndex(entries.filter((e) => e.slug !== legend.slug)))
      .catch(() => toast.error("Couldn't load the list of legends."));
  }, [open, index, legend.slug]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!index || !q || other) return [];
    return index.filter((e) => e.name.toLowerCase().includes(q)).slice(0, 6);
  }, [index, query, other]);

  function reset() {
    setQuery("");
    setOther(null);
    setRelation("");
    setNote("");
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus /> Add
        </Button>
      </DialogTrigger>
      <DialogContent title="Add a connection" description="Only add relationships you can back up with a source.">
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!other || !relation) return;
            startTransition(async () => {
              const res = await addConnection(legend.id, relation, other.slug, note);
              if (res.ok) {
                toast.success(res.message ?? "Connection added");
                setOpen(false);
                reset();
              } else {
                toast.error(res.error);
              }
            });
          }}
        >
          <fieldset className="min-w-0 space-y-2">
            <legend className="mb-2 text-sm font-medium">{legend.name}…</legend>
            <div className="flex flex-wrap gap-2">
              {RELATIONS.map((r) => (
                <label
                  key={r.id}
                  className={cn(
                    "cursor-pointer rounded-full border px-3.5 py-2 text-sm transition has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lime",
                    relation === r.id ? "border-violet bg-surface-2" : "border-line hover:border-violet/50",
                  )}
                >
                  <input
                    type="radio"
                    name="relation"
                    value={r.id}
                    checked={relation === r.id}
                    onChange={() => setRelation(r.id)}
                    className="sr-only"
                  />
                  {r.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-2">
            <label htmlFor="connection-other" className="text-sm font-medium">
              Which legend?
            </label>
            {other ? (
              <p className="flex items-center justify-between gap-2 rounded-2xl border border-violet bg-surface-2 px-4 py-3 text-sm">
                <span className="font-medium">{other.name}</span>
                <button type="button" onClick={() => setOther(null)} className="text-muted hover:text-fg" aria-label="Choose someone else">
                  <X className="size-4" />
                </button>
              </p>
            ) : (
              <>
                <Input
                  id="connection-other"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={index ? "Start typing a name" : "Loading legends…"}
                  autoComplete="off"
                />
                {matches.length > 0 && (
                  <ul className="overflow-hidden rounded-2xl border border-line">
                    {matches.map((m) => (
                      <li key={m.slug}>
                        <button
                          type="button"
                          onClick={() => setOther(m)}
                          className="flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left text-sm transition hover:bg-surface-2"
                        >
                          <span className="font-medium">{m.name}</span>
                          {m.year && <span className="font-mono text-xs text-muted">{m.year}</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {index && query.trim() && matches.length === 0 && (
                  <p className="text-sm text-muted">No legend by that name yet.</p>
                )}
              </>
            )}
          </div>

          <label className="block space-y-2">
            <span className="text-sm font-medium">
              How? <span className="font-normal text-muted">(optional)</span>
            </span>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={NOTE_CHARS}
              placeholder="e.g. Doctoral advisor at MIT (1963)"
            />
          </label>

          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={!other || !relation || pending}>
              {pending && <LoaderCircle className="animate-spin" />} Add connection
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
