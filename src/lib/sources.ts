/** A legend's sources: the main source link plus further ones, numbered so the biography can cite them. */

export const MAX_SOURCES = 8;

export type Source = { title: string; url: string };

const httpsUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.includes(".") ? url.toString() : null;
  } catch {
    return null;
  }
};

/** "Title | https://…" or a bare "https://…" link; null if there's no usable https link. */
export function parseSource(line: string): Source | null {
  const at = line.lastIndexOf("|");
  const title = at >= 0 ? line.slice(0, at).trim() : "";
  const url = httpsUrl((at >= 0 ? line.slice(at + 1) : line).trim());
  return url ? { title, url } : null;
}

/** A readable name for a link without a title: "Wikipedia: Alan Turing", or the site's domain. */
export function sourceTitle(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    const wiki = host.match(/^([a-z-]+)\.wikipedia\.org$/);
    if (wiki && u.pathname.startsWith("/wiki/")) {
      const page = decodeURIComponent(u.pathname.slice(6)).replace(/_/g, " ");
      return `Wikipedia${wiki[1] === "en" ? "" : ` (${wiki[1]})`}: ${page}`;
    }
    return host;
  } catch {
    return url;
  }
}

/** The numbered list shown under a biography: the main source first, then the rest, without repeats. */
export function referencesFor(sourceUrl: string, sources: string[]): Source[] {
  const out: Source[] = [];
  const seen = new Set<string>();
  for (const s of [sourceUrl ? parseSource(sourceUrl) : null, ...sources.map(parseSource)]) {
    if (!s || seen.has(s.url)) continue;
    seen.add(s.url);
    out.push({ url: s.url, title: s.title || sourceTitle(s.url) });
  }
  return out;
}

export type CitationPart = { text: string } | { ref: number };

/** Splits a paragraph around markers like "[2]" that point at one of `count` references. */
export function citationParts(text: string, count: number): CitationPart[] {
  const parts: CitationPart[] = [];
  let last = 0;
  for (const m of text.matchAll(/\[(\d{1,2})\]/g)) {
    const n = Number(m[1]);
    if (n < 1 || n > count) continue;
    if (m.index > last) parts.push({ text: text.slice(last, m.index) });
    parts.push({ ref: n });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
