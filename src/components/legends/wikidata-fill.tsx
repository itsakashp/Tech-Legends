"use client";

import { ArrowRight, Check, CircleX, ExternalLink, LoaderCircle, RefreshCw, Search, Sparkles, TriangleAlert } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { findOnWikidata, importCommonsPhoto, loadFromWikidata } from "@/actions/wikidata";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { LIMITS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { wikidataUrl, type WikidataMatch, type WikidataPerson } from "@/lib/wikidata";
import type { LegendFormValues } from "./legend-form";
import type { UploadItem } from "./uploader";

type FactKey = "name" | "knownFor" | "born" | "died" | "POB" | "fields" | "awards" | "sourceUrl" | "image";

const LABELS: Record<FactKey, string> = {
  name: "Name",
  knownFor: "Known for",
  born: "Born",
  died: "Died",
  POB: "Birthplace",
  fields: "Fields",
  awards: "Awards",
  sourceUrl: "Source link",
  image: "Portrait",
};

/** The facts Wikidata had, in form order. */
function factsOf(person: WikidataPerson): FactKey[] {
  return (Object.keys(LABELS) as FactKey[]).filter((key) => {
    const value = key === "image" ? person.image : person[key];
    return Array.isArray(value) ? value.length > 0 : Boolean(value);
  });
}

function isEmpty(values: LegendFormValues, imageCount: number, key: FactKey) {
  if (key === "image") return imageCount === 0;
  const value = values[key];
  return Array.isArray(value) ? value.length === 0 : !value.trim();
}

export function WikidataFill({
  legendId,
  values,
  imageCount,
  onApply,
}: {
  legendId?: string;
  values: LegendFormValues;
  imageCount: number;
  onApply: (patch: Partial<LegendFormValues>, image?: UploadItem) => void;
}) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<WikidataMatch[] | null>(null);
  const [person, setPerson] = useState<WikidataPerson | null>(null);
  const [selected, setSelected] = useState<Set<FactKey>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();
  const [step, setStep] = useState<"search" | "load" | "apply" | null>(null);

  const run = (what: typeof step, fn: () => Promise<void>) => {
    setError(null);
    setStep(what);
    startTransition(fn);
  };

  function search() {
    if (!query.trim()) return;
    run("search", async () => {
      setPerson(null);
      const res = await findOnWikidata(query);
      if (!res.ok) return setError(res.error);
      const found = res.data ?? [];
      setMatches(found);
      if (found.length === 0) setError("No matches on Wikidata. Try the full name or paste their Wikipedia link.");
      // A pasted link points at one item: go straight to its facts.
      else if (found.length === 1 && /^(https?:|q\d)/i.test(query.trim())) await load(found[0]!.id);
    });
  }

  async function load(id: string) {
    const res = await loadFromWikidata(id);
    if (!res.ok || !res.data) return setError(res.ok ? "Nothing found." : res.error);
    const facts = factsOf(res.data);
    setPerson(res.data);
    // Pre-tick what would fill an empty field; on a new legend that's everything Wikidata has.
    setSelected(new Set(facts.filter((key) => isEmpty(values, imageCount, key) && (key !== "image" || imageCount < LIMITS.imagesPerLegend))));
  }

  function apply() {
    if (!person) return;
    run("apply", async () => {
      const patch: Partial<LegendFormValues> = { wikidataId: person.id };
      for (const key of selected) {
        if (key === "image") continue;
        if (key === "awards") patch.awards = person.awards.join("\n");
        else if (key === "fields") patch.fields = person.fields;
        else patch[key] = person[key];
      }
      let image: UploadItem | undefined;
      if (selected.has("image") && person.image) {
        const res = await importCommonsPhoto(person.image);
        if (res.ok && res.data) image = { key: res.data.filename, ...res.data };
        else toast.error(res.ok ? "Couldn't import the portrait." : res.error);
      }
      onApply(patch, image);
      toast.success(`Filled ${selected.size} ${selected.size === 1 ? "field" : "fields"} from Wikidata. Check them before publishing.`);
      setPerson(null);
      setMatches(null);
      setQuery("");
    });
  }

  const toggle = (key: FactKey) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const duplicate = person?.existing && person.existing.id !== legendId ? person.existing : null;

  return (
    <fieldset className="glass min-w-0 space-y-5 rounded-[28px] p-5 sm:p-7">
      <legend className="sr-only">Fill from Wikidata</legend>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
            <Sparkles className="size-5 text-lime" /> Fill from Wikidata
          </h2>
          <p className="mt-1 text-sm text-muted">
            Search by name or paste a Wikipedia link. Dates, birthplace, awards and a credited portrait fill in for you; the
            story is yours to write.
          </p>
        </div>
        {values.wikidataId && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-muted">
              Linked to{" "}
              <a href={wikidataUrl(values.wikidataId)} target="_blank" rel="noopener noreferrer" className="text-fg hover:underline">
                {values.wikidataId}
              </a>
              <button
                type="button"
                className="text-muted transition hover:text-danger"
                aria-label="Unlink from Wikidata"
                onClick={() => onApply({ wikidataId: "" })}
              >
                <CircleX className="size-3.5" />
              </button>
            </span>
            {!person && (
              <button
                type="button"
                disabled={busy}
                onClick={() => run("load", () => load(values.wikidataId))}
                className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-muted transition hover:bg-surface-2 hover:text-fg"
              >
                {busy && step === "load" ? <LoaderCircle className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
                Refresh facts
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <Input
          aria-label="Name or Wikipedia link"
          className="min-w-0"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            // This sits inside the legend form: Enter searches instead of submitting it.
            if (e.key === "Enter") {
              e.preventDefault();
              search();
            }
          }}
          placeholder="e.g. Margaret Hamilton or https://en.wikipedia.org/wiki/…"
          maxLength={300}
        />
        <Button
          type="button"
          variant="secondary"
          onClick={search}
          disabled={busy || !query.trim()}
          className="shrink-0"
          aria-label="Search Wikidata"
        >
          {busy && step === "search" ? <LoaderCircle className="animate-spin" /> : <Search />}
          <span className="hidden sm:inline">Search</span>
        </Button>
      </div>

      {error && (
        <p role="alert" className="flex items-center gap-2 text-sm text-danger">
          <TriangleAlert className="size-4 shrink-0" /> {error}
        </p>
      )}

      <AnimatePresence initial={false} mode="wait">
        {person ? (
          <motion.div key="person" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm">
                <span className="font-medium">{person.name}</span>{" "}
                <a
                  href={wikidataUrl(person.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-muted hover:text-fg"
                >
                  {person.id} <ExternalLink className="size-3" />
                </a>
              </p>
              {matches && matches.length > 1 && (
                <button type="button" onClick={() => setPerson(null)} className="text-sm text-muted underline-offset-4 hover:text-fg hover:underline">
                  Back to results
                </button>
              )}
            </div>

            {duplicate && (
              <p className="flex flex-wrap items-center gap-2 rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
                <TriangleAlert className="size-4 shrink-0" /> {duplicate.name} is already on Tech Legends.
                <Link href={`/legends/${duplicate.slug}`} className="font-medium underline underline-offset-4">
                  Open their page
                </Link>
              </p>
            )}

            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
              {factsOf(person).map((key) => {
                const imageFull = key === "image" && imageCount >= LIMITS.imagesPerLegend;
                return (
                  <li key={key}>
                    <label className={cn("flex gap-3 px-4 py-3 text-sm", imageFull ? "opacity-60" : "cursor-pointer hover:bg-surface-2/60")}>
                      <input
                        type="checkbox"
                        checked={selected.has(key)}
                        disabled={imageFull}
                        onChange={() => toggle(key)}
                        className="mt-0.5 size-4 shrink-0 accent-[var(--violet)]"
                      />
                      <span className="w-24 shrink-0 text-muted">{LABELS[key]}</span>
                      <span className="min-w-0 flex-1 break-words">
                        <FactValue person={person} fact={key} />
                        {!isEmpty(values, imageCount, key) && key !== "image" && (
                          <span className="mt-1 block text-xs text-muted">Replaces what you&apos;ve entered</span>
                        )}
                        {imageFull && <span className="mt-1 block text-xs text-muted">Remove an image to add this one</span>}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>

            {person.notes.length > 0 && (
              <ul className="space-y-1 text-sm text-muted">
                {person.notes.map((note) => (
                  <li key={note} className="flex items-start gap-2">
                    <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-lime" /> {note}
                  </li>
                ))}
              </ul>
            )}

            <div className="flex justify-end">
              <Button type="button" onClick={apply} disabled={busy || selected.size === 0}>
                {busy && step === "apply" ? <LoaderCircle className="animate-spin" /> : <Check />}
                Fill {selected.size} {selected.size === 1 ? "field" : "fields"}
              </Button>
            </div>
          </motion.div>
        ) : matches && matches.length > 0 ? (
          <motion.ul key="matches" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-2">
            {matches.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run("load", () => load(m.id))}
                  className="flex w-full items-center gap-3 rounded-2xl border border-line px-4 py-3 text-left transition hover:border-violet/60 hover:bg-surface-2/60 disabled:opacity-60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{m.label}</span>
                    <span className="block truncate text-sm text-muted">{m.description || m.id}</span>
                  </span>
                  {busy && step === "load" ? <LoaderCircle className="size-4 animate-spin text-muted" /> : <ArrowRight className="size-4 text-muted" />}
                </button>
              </li>
            ))}
          </motion.ul>
        ) : null}
      </AnimatePresence>
    </fieldset>
  );
}

function FactValue({ person, fact }: { person: WikidataPerson; fact: FactKey }): ReactNode {
  switch (fact) {
    case "born":
    case "died":
      return formatDate(`${person[fact]}T00:00:00.000Z`);
    case "fields":
      return person.fields.join(", ");
    case "awards":
      return person.awards.join(" · ");
    case "sourceUrl":
      return <span className="text-muted">{person.sourceUrl.replace(/^https:\/\//, "")}</span>;
    case "image":
      return (
        <span>
          {person.image} <span className="text-muted">from Wikimedia Commons, credited automatically</span>
        </span>
      );
    default:
      return person[fact];
  }
}
