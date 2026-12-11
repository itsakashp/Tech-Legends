/** What's missing from each legend's page, and where a member can fill it in. */

export const SHORT_BIO_CHARS = 400;

export const GAPS = [
  { id: "photo", label: "Photo", need: "No portrait yet" },
  { id: "known-for", label: "Known for", need: "No one-line summary" },
  { id: "fields", label: "Fields", need: "Not tagged with a field" },
  { id: "bio", label: "Biography", need: `Biography under ${SHORT_BIO_CHARS} characters` },
  { id: "birthplace", label: "Birthplace", need: "Birthplace unknown" },
  { id: "quote", label: "Quote", need: "No quote" },
  { id: "source", label: "Source", need: "No source link" },
  { id: "citations", label: "Citation needed", need: "Claims flagged as needing a source" },
  { id: "connections", label: "Connections", need: "Not connected to anyone yet" },
] as const;

export type GapId = (typeof GAPS)[number]["id"];

export type GapInput = {
  images: number;
  knownFor: string;
  fields: string[];
  about: string;
  POB: string;
  quote: string;
  sourceUrl: string;
  sources: string[];
  /** Open "citation needed" flags. */
  openFlags: number;
  connections: number;
};

export function gapsOf(l: GapInput): GapId[] {
  const missing: Record<GapId, boolean> = {
    photo: l.images === 0,
    "known-for": !l.knownFor.trim(),
    fields: l.fields.length === 0,
    bio: l.about.trim().length < SHORT_BIO_CHARS,
    birthplace: !l.POB.trim(),
    quote: !l.quote.trim(),
    source: !l.sourceUrl.trim() && l.sources.length === 0,
    citations: l.openFlags > 0,
    connections: l.connections === 0,
  };
  return GAPS.map((g) => g.id).filter((id) => missing[id]);
}

/** Where to fix a gap. Photos aren't part of suggestions, so others share one in the comments instead. */
export function fixHref(gap: GapId, slug: string, canEdit: boolean) {
  if (gap === "connections") return `/legends/${slug}#connections-heading`;
  if (gap === "citations") return `/legends/${slug}#sources-heading`;
  if (gap === "photo") return canEdit ? `/legends/${slug}/edit` : `/legends/${slug}#comments-heading`;
  return canEdit ? `/legends/${slug}/edit` : `/legends/${slug}/suggest`;
}

const isEmpty = (v: unknown) => v === undefined || v === null || (typeof v === "string" ? !v.trim() : Array.isArray(v) && v.length === 0);

/** Whether a change filled in at least one fact that was empty before. */
export function filledGap(before: Record<string, unknown> | undefined, after: Record<string, unknown> | undefined) {
  return Object.entries(after ?? {}).some(([key, value]) => !isEmpty(value) && isEmpty(before?.[key]));
}
