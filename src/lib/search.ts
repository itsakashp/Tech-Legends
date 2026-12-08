/** Search helpers shared by the explore query and its result snippets. */
export const MAX_TERMS = 6;

/** Splits a query into distinct lowercase terms (quotes and punctuation stripped). */
export function searchTerms(q: string): string[] {
  const terms = q
    .toLowerCase()
    .replace(/["“”]/g, " ")
    .split(/[\s,;]+/)
    .map((t) => t.replace(/^[^\p{L}\p{N}+#]+|[^\p{L}\p{N}+#]+$/gu, ""))
    .filter((t) => t.length > 0);
  return [...new Set(terms)].slice(0, MAX_TERMS);
}

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Relative importance of a match in each field, used to rank results. */
export const FIELD_WEIGHTS = { name: 12, knownFor: 6, fields: 4, awards: 3, POB: 2, quote: 2, about: 1 } as const;
export type SearchField = keyof typeof FIELD_WEIGHTS;

export type Snippet = { before: string; match: string; after: string };

/** A short excerpt around the first term found in `text`, trimmed to whole words. */
export function buildSnippet(text: string, terms: string[], radius = 80): Snippet | null {
  if (!text || terms.length === 0) return null;
  const clean = text.replace(/\s+/g, " ");
  const lower = clean.toLowerCase();
  let best: { index: number; term: string } | null = null;
  for (const term of terms) {
    const index = lower.indexOf(term);
    if (index !== -1 && (!best || index < best.index)) best = { index, term };
  }
  if (!best) return null;
  let start = Math.max(0, best.index - radius);
  let end = Math.min(clean.length, best.index + best.term.length + radius);
  if (start > 0) start = clean.indexOf(" ", start) + 1 || start;
  if (end < clean.length) end = clean.lastIndexOf(" ", end) > best.index ? clean.lastIndexOf(" ", end) : end;
  return {
    before: `${start > 0 ? "…" : ""}${clean.slice(start, best.index)}`,
    match: clean.slice(best.index, best.index + best.term.length),
    after: `${clean.slice(best.index + best.term.length, end)}${end < clean.length ? "…" : ""}`,
  };
}

/** True when every term already appears in the card's headline text, so no bio snippet is needed. */
export function matchedInHeadline(terms: string[], name: string, knownFor: string): boolean {
  const headline = `${name} ${knownFor}`.toLowerCase();
  return terms.every((t) => headline.includes(t));
}
