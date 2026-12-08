import { z } from "zod";
import { legendSchema } from "@/lib/validation";

/**
 * Bulk import format: a JSON array of legends (or `{ "legends": [...] }`). Accepts the same shape as
 * scripts/data/curation.ts, so `bio` works as an alias for `about` and `portrait.file` for
 * `portrait.commonsFile`.
 */
export const MAX_IMPORT = 100;

const portraitSchema = z
  .object({
    commonsFile: z.string().trim().min(1).max(300).optional(),
    file: z.string().trim().min(1).max(300).optional(),
    credit: z.string().trim().max(120).optional(),
  })
  .refine((p) => p.commonsFile || p.file, { message: "portrait needs a Wikimedia Commons file name" })
  .transform((p) => ({ commonsFile: (p.commonsFile ?? p.file)!, credit: p.credit || undefined }));

const rawItemSchema = z.looseObject({
  name: z.unknown(),
  about: z.unknown().optional(),
  bio: z.unknown().optional(),
  portrait: z.unknown().optional(),
});

export type ImportLegend = z.output<typeof legendSchema> & {
  portrait?: { commonsFile: string; credit?: string };
};

export type ParsedRow =
  | { index: number; name: string; ok: true; legend: ImportLegend }
  | { index: number; name: string; ok: false; errors: string[] };

/** One message per field (the first), so a bad date doesn't produce four similar errors. */
function describe(error: z.ZodError): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(key ? `${key}: ${issue.message}` : issue.message);
  }
  return out;
}

/** Validates one item exactly like the legend form does, plus the optional portrait. */
export function parseImportItem(raw: unknown, index = 0): ParsedRow {
  const base = rawItemSchema.safeParse(raw);
  const name = base.success && typeof base.data.name === "string" ? base.data.name : `Item ${index + 1}`;
  if (!base.success) return { index, name, ok: false, errors: ["Each item must be an object"] };
  const item = base.data as Record<string, unknown>;

  const legend = legendSchema.safeParse({
    name: item.name,
    born: item.born,
    died: item.died ?? "",
    POB: item.POB ?? item.birthplace,
    knownFor: item.knownFor ?? "",
    fields: item.fields ?? [],
    about: item.about ?? item.bio,
    quote: item.quote ?? "",
    quoteSource: item.quoteSource ?? "",
    sourceUrl: item.sourceUrl ?? "",
    images: [],
  });
  const portrait = item.portrait === undefined ? undefined : portraitSchema.safeParse(item.portrait);
  const errors = [
    ...(legend.success ? [] : describe(legend.error)),
    ...(portrait && !portrait.success ? describe(portrait.error).map((e) => `portrait: ${e}`) : []),
  ];
  if (errors.length || !legend.success) return { index, name, ok: false, errors };
  return { index, name, ok: true, legend: { ...legend.data, ...(portrait?.success ? { portrait: portrait.data } : {}) } };
}

/** Parses the pasted text; returns a top-level error or one row per item. */
export function parseImportText(text: string): { error: string } | { rows: ParsedRow[] } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (err) {
    return { error: `Not valid JSON: ${(err as Error).message}` };
  }
  const list = Array.isArray(json)
    ? json
    : json && typeof json === "object" && Array.isArray((json as { legends?: unknown }).legends)
      ? (json as { legends: unknown[] }).legends
      : null;
  if (!list) return { error: 'Expected a JSON array of legends, or { "legends": [...] }.' };
  if (list.length === 0) return { error: "The list is empty." };
  if (list.length > MAX_IMPORT) return { error: `Import at most ${MAX_IMPORT} legends at a time.` };

  const rows = list.map((item, i) => parseImportItem(item, i));
  const seen = new Map<string, number>();
  return {
    rows: rows.map((row) => {
      const key = row.name.trim().toLowerCase();
      const first = seen.get(key);
      if (first === undefined) {
        seen.set(key, row.index);
        return row;
      }
      return { index: row.index, name: row.name, ok: false, errors: [`Duplicate of item ${first + 1} in this list`] };
    }),
  };
}

export const IMPORT_EXAMPLE = `[
  {
    "name": "Grace Hopper",
    "born": "1906-12-09",
    "died": "1992-01-01",
    "POB": "New York City, USA",
    "knownFor": "Built one of the first compilers and shaped COBOL",
    "fields": ["Programming Languages", "Software Engineering"],
    "about": "Grace Hopper earned a PhD in mathematics from Yale...\\n\\nSecond paragraph...",
    "quote": "",
    "quoteSource": "",
    "sourceUrl": "https://en.wikipedia.org/wiki/Grace_Hopper",
    "portrait": { "commonsFile": "Commodore Grace M. Hopper, USN (covered).jpg" }
  }
]`;
