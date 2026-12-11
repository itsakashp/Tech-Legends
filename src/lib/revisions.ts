/**
 * Edit history for legends: which facts are tracked, what changed between two versions, and a
 * word-level diff for showing it. Shared by the server actions, the history page and tests.
 */

/** The facts kept in each revision. Portraits are managed separately and aren't versioned. */
export const TRACKED = [
  { key: "name", label: "Name", kind: "text" },
  { key: "knownFor", label: "Known for", kind: "text" },
  { key: "fields", label: "Fields", kind: "list" },
  { key: "born", label: "Born", kind: "text" },
  { key: "died", label: "Died", kind: "text" },
  { key: "POB", label: "Birthplace", kind: "text" },
  { key: "awards", label: "Awards", kind: "list" },
  { key: "about", label: "Biography", kind: "long" },
  { key: "quote", label: "Quote", kind: "long" },
  { key: "quoteSource", label: "Quote source", kind: "text" },
  { key: "sourceUrl", label: "Source link", kind: "text" },
  { key: "sources", label: "Further sources", kind: "list" },
] as const;

export type TrackedKey = (typeof TRACKED)[number]["key"];
type ListKey = Extract<(typeof TRACKED)[number], { kind: "list" }>["key"];
export type Tracked = { [K in TrackedKey]: K extends ListKey ? string[] : string };

export const trackedInfo = (key: TrackedKey) => TRACKED.find((t) => t.key === key)!;

const same = (a: string | string[] | undefined, b: string | string[] | undefined) =>
  Array.isArray(a) || Array.isArray(b) ? JSON.stringify(a ?? []) === JSON.stringify(b ?? []) : (a ?? "") === (b ?? "");

/** Keys whose values differ, in display order. */
export function changedKeys(before: Partial<Tracked>, after: Partial<Tracked>): TrackedKey[] {
  return TRACKED.map((t) => t.key).filter((k) => k in after && !same(before[k], after[k]));
}

export function pick(values: Partial<Tracked>, keys: TrackedKey[]): Partial<Tracked> {
  return Object.fromEntries(keys.filter((k) => k in values).map((k) => [k, values[k]])) as Partial<Tracked>;
}

/** Form values in the shape revisions store (dates as YYYY-MM-DD, empty optional fields as ""). */
export function trackedFromInput(input: {
  name: string;
  knownFor?: string;
  fields: string[];
  born: string;
  died?: string;
  POB: string;
  awards: string[];
  about: string;
  quote?: string;
  quoteSource?: string;
  sourceUrl?: string;
  sources?: string[];
}): Tracked {
  return {
    name: input.name,
    knownFor: input.knownFor ?? "",
    fields: input.fields,
    born: input.born,
    died: input.died ?? "",
    POB: input.POB,
    awards: input.awards,
    about: input.about,
    quote: input.quote ?? "",
    quoteSource: input.quoteSource ?? "",
    sourceUrl: input.sourceUrl ?? "",
    sources: input.sources ?? [],
  };
}

export type DiffPart = { type: "same" | "add" | "del"; text: string };

/**
 * Word-level diff (longest common subsequence over words and the spaces between them). Long texts
 * that would make the table too big fall back to a whole-text replacement.
 */
export function diffWords(before: string, after: string): DiffPart[] {
  const a = before.match(/\s+|[^\s]+/g) ?? [];
  const b = after.match(/\s+|[^\s]+/g) ?? [];
  if (a.length * b.length > 4_000_000) {
    return [...(before ? [{ type: "del" as const, text: before }] : []), ...(after ? [{ type: "add" as const, text: after }] : [])];
  }
  const cols = b.length + 1;
  const table = new Uint32Array((a.length + 1) * cols);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i * cols + j] =
        a[i] === b[j] ? table[(i + 1) * cols + j + 1]! + 1 : Math.max(table[(i + 1) * cols + j]!, table[i * cols + j + 1]!);
    }
  }
  const parts: DiffPart[] = [];
  const push = (type: DiffPart["type"], text: string) => {
    const last = parts[parts.length - 1];
    if (last?.type === type) last.text += text;
    else parts.push({ type, text });
  };
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push("same", a[i]!);
      i++;
      j++;
    } else if (table[(i + 1) * cols + j]! >= table[i * cols + j + 1]!) {
      push("del", a[i++]!);
    } else {
      push("add", b[j++]!);
    }
  }
  while (i < a.length) push("del", a[i++]!);
  while (j < b.length) push("add", b[j++]!);
  return parts;
}

/** Shortens long unchanged stretches to a little context either side of each change. */
export function condense(parts: DiffPart[], context = 90): DiffPart[] {
  if (!parts.some((p) => p.type !== "same")) return parts;
  return parts.map((p, i) => {
    if (p.type !== "same" || p.text.length <= context * 2 + 20) return p;
    const head = p.text.slice(0, context).replace(/\s+\S*$/, "");
    const tail = p.text.slice(-context).replace(/^\S*\s+/, "");
    if (i === 0) return { ...p, text: `… ${tail}` };
    if (i === parts.length - 1) return { ...p, text: `${head} …` };
    return { ...p, text: `${head} … ${tail}` };
  });
}

/** Items added to and removed from a list field. */
export function diffList(before: string[], after: string[]) {
  return { added: after.filter((x) => !before.includes(x)), removed: before.filter((x) => !after.includes(x)) };
}

export const SUMMARY_CHARS = 200;
