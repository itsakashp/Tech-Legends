import "server-only";
import type { HydratedDocument, InferSchemaType, Types } from "mongoose";
import type { Legend } from "@/models/Legend";
import { changedKeys, pick, SUMMARY_CHARS, type Tracked, type TrackedKey } from "@/lib/revisions";
import { Revision } from "@/models/Revision";

type LegendFields = {
  name: string;
  knownFor?: string | null;
  fields?: string[] | null;
  born?: Date | null;
  DOB?: string | null;
  died?: Date | null;
  POB?: string | null;
  awards?: string[] | null;
  about?: string | null;
  quote?: string | null;
  quoteSource?: string | null;
  sourceUrl?: string | null;
  sources?: string[] | null;
};

const ymd = (d: Date | null | undefined) => (d ? new Date(d).toISOString().slice(0, 10) : "");

/** A legend's current facts in revision form. */
export function trackedFromDoc(doc: LegendFields): Tracked {
  const born = doc.born ?? (doc.DOB && !Number.isNaN(Date.parse(doc.DOB)) ? new Date(doc.DOB) : null);
  return {
    name: doc.name,
    knownFor: doc.knownFor ?? "",
    fields: [...(doc.fields ?? [])],
    born: ymd(born),
    died: ymd(doc.died),
    POB: doc.POB ?? "",
    awards: [...(doc.awards ?? [])],
    // Older edits may have stored CRLF line breaks; compare them as plain newlines.
    about: (doc.about ?? "").replace(/\r\n?/g, "\n"),
    quote: (doc.quote ?? "").replace(/\r\n?/g, "\n"),
    quoteSource: doc.quoteSource ?? "",
    sourceUrl: doc.sourceUrl ?? "",
    sources: [...(doc.sources ?? [])],
  };
}

type LegendDocument = HydratedDocument<InferSchemaType<(typeof Legend)["schema"]>>;

/** Writes revision values onto a legend document (not saved). Empty optional fields are removed. */
export function applyTracked(doc: LegendDocument, values: Partial<Tracked>) {
  for (const key of Object.keys(values) as TrackedKey[]) {
    const value = values[key];
    if (key === "born") {
      doc.set("born", new Date(`${value}T00:00:00Z`));
      doc.set("DOB", value); // keeps the v1 field meaningful for rollback
    } else if (key === "died") {
      doc.set("died", value ? new Date(`${value}T00:00:00Z`) : undefined);
    } else if (key === "fields") {
      doc.set("fields", value);
    } else if (key === "awards" || key === "sources") {
      doc.set(key, (value as string[]).length ? value : undefined);
    } else if (key === "name" || key === "about" || key === "POB") {
      doc.set(key, value);
    } else {
      doc.set(key, value ? value : undefined);
    }
  }
}

/** Records a direct edit (or the creation) of a legend. Does nothing when no tracked fact changed. */
export async function recordEdit(legendId: Types.ObjectId, authorId: string, before: Tracked | null, after: Tracked, summary: string) {
  const note = summary.trim().slice(0, SUMMARY_CHARS);
  if (!before) {
    await Revision.create({ legend: legendId, author: authorId, kind: "create", status: "applied", summary: note, after });
    return;
  }
  const keys = changedKeys(before, after);
  if (keys.length === 0) return;
  await Revision.create({
    legend: legendId,
    author: authorId,
    kind: "edit",
    status: "applied",
    summary: note,
    before: pick(before, keys),
    after: pick(after, keys),
  });
}
