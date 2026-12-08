/**
 * Wikidata helpers for the legend form's auto-fill: parsing what people paste, and turning an
 * entity's claims into form values. Network calls live in wikidata-fetch.ts.
 */
import { FIELDS, LIMITS, type Field } from "@/lib/constants";

export type WikidataMatch = { id: string; label: string; description: string };

/** Facts found for one person, shaped like the legend form. Empty strings mean "not on Wikidata". */
export type WikidataPerson = {
  id: string;
  name: string;
  knownFor: string;
  born: string;
  died: string;
  POB: string;
  fields: Field[];
  awards: string[];
  sourceUrl: string;
  /** Wikimedia Commons file name of the main image. */
  image: string | null;
  /** Things the person filling the form should double-check. */
  notes: string[];
  /** A legend already linked to this item or with this name. */
  existing: { id: string; slug: string; name: string } | null;
};

export type WikidataQuery =
  | { kind: "id"; id: string }
  | { kind: "wikipedia"; lang: string; title: string }
  | { kind: "search"; text: string };

export const wikidataUrl = (id: string) => `https://www.wikidata.org/wiki/${id}`;
export const isWikidataId = (v: string) => /^Q[1-9]\d{0,11}$/.test(v);

/** Accepts "Q7251", a wikidata.org item link, a Wikipedia article link, or a name to search for. */
export function parseWikidataQuery(input: string): WikidataQuery | null {
  const text = input.trim();
  if (!text) return null;
  if (/^q[1-9]\d{0,11}$/i.test(text)) return { kind: "id", id: text.toUpperCase() };
  const item = text.match(/^https?:\/\/(?:www\.|m\.)?wikidata\.org\/(?:wiki|entity)\/(Q[1-9]\d{0,11})\b/i);
  if (item) return { kind: "id", id: item[1]!.toUpperCase() };
  const article = text.match(/^https?:\/\/([a-z]{2,12}(?:-[a-z]{2,8})?)(?:\.m)?\.wikipedia\.org\/wiki\/([^?#]+)/i);
  if (article) {
    let title = article[2]!;
    try {
      title = decodeURIComponent(title);
    } catch {
      // keep the raw title
    }
    return { kind: "wikipedia", lang: article[1]!.toLowerCase(), title: title.replace(/_/g, " ") };
  }
  if (/^https?:\/\//i.test(text)) return null;
  return { kind: "search", text: text.slice(0, 100) };
}

type Snak = { snaktype?: string; datavalue?: { value?: unknown } };
export type Claim = { rank?: "preferred" | "normal" | "deprecated"; mainsnak?: Snak };
export type Claims = Record<string, Claim[] | undefined>;

/** Values of a property, preferred statements first, deprecated and "unknown value" ones skipped. */
export function claimValues(claims: Claims | undefined, prop: string): unknown[] {
  const list = (claims?.[prop] ?? []).filter((c) => c.rank !== "deprecated" && c.mainsnak?.snaktype === "value");
  const preferred = list.filter((c) => c.rank === "preferred");
  return (preferred.length ? [...preferred, ...list.filter((c) => c.rank !== "preferred")] : list)
    .map((c) => c.mainsnak?.datavalue?.value)
    .filter((v) => v !== undefined);
}

export const itemIds = (claims: Claims | undefined, prop: string) => [
  ...new Set(
    claimValues(claims, prop)
      .map((v) => (v as { id?: string }).id)
      .filter((id): id is string => typeof id === "string" && isWikidataId(id)),
  ),
];

const JULIAN = "http://www.wikidata.org/entity/Q1985786";

/** Proleptic Julian calendar date to Gregorian, via the Julian day number. */
export function julianToGregorian(y: number, m: number, d: number) {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  const jdn = d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - 32083;
  const b = jdn + 32044;
  const c = Math.floor((4 * b + 3) / 146097);
  const e = b - Math.floor((146097 * c) / 4);
  const f = Math.floor((4 * e + 3) / 1461);
  const g = e - Math.floor((1461 * f) / 4);
  const h = Math.floor((5 * g + 2) / 153);
  return {
    y: 100 * c + f - 4800 + Math.floor(h / 10),
    m: h + 3 - 12 * Math.floor(h / 10),
    d: g - Math.floor((153 * h + 2) / 5) + 1,
  };
}

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

/**
 * A Wikidata time value as "YYYY-MM-DD". Returns the year alone when Wikidata isn't precise to the
 * day, so the caller can say so instead of inventing a date.
 */
export function wikidataDate(value: unknown): { date: string } | { year: number } | null {
  const v = value as { time?: string; precision?: number; calendarmodel?: string } | undefined;
  const m = v?.time?.match(/^\+(\d{4,})-(\d{2})-(\d{2})T/);
  if (!m) return null;
  let date = { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
  if ((v!.precision ?? 0) < 11 || date.m === 0 || date.d === 0) return (v!.precision ?? 0) >= 9 ? { year: date.y } : null;
  if (v!.calendarmodel === JULIAN) date = julianToGregorian(date.y, date.m, date.d);
  return { date: `${pad(date.y, 4)}-${pad(date.m)}-${pad(date.d)}` };
}

/** "British mathematician and computer scientist (1912–1954)" → "British mathematician and computer scientist". */
export function cleanDescription(description: string): string {
  const text = description
    .replace(/\s*\([^)]*\d{3,4}[^)]*\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clip(text.charAt(0).toUpperCase() + text.slice(1), LIMITS.knownForChars);
}

function clip(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > max / 2 ? cut.lastIndexOf(" ") : cut.length).replace(/[,;:\s]+$/, "")}…`;
}

const listJoin = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/** "Known for": up to three notable works when they fit, otherwise the item's description. */
export function knownForFrom(works: string[], description: string): string {
  const fitting: string[] = [];
  for (const work of works.slice(0, 3)) {
    if (listJoin([...fitting, work]).length > LIMITS.knownForChars) break;
    fitting.push(work);
  }
  return fitting.length ? listJoin(fitting) : cleanDescription(description);
}

const FIELD_RULES: [RegExp, Field][] = [
  [/programming language|compiler/i, "Programming Languages"],
  [/operating system|unix|linux|kernel/i, "Operating Systems"],
  [/world wide web|internet|\bweb\b|hypertext|networking/i, "Web & Internet"],
  [/artificial intelligence|machine learning|neural network|deep learning|computer vision/i, "Artificial Intelligence"],
  [/algorithm|theoretical computer science|computability|complexity theory|logician|\blogic\b|information theory/i, "Algorithms & Theory"],
  [/cryptograph|cryptolog|cryptanaly|computer security|information security/i, "Cryptography & Security"],
  [/electrical engineer|electronic|hardware|computer architecture|microprocessor|semiconductor|integrated circuit|computer engineer/i, "Hardware"],
  [/free software|open[- ]source/i, "Open Source"],
  [/entrepreneur|businessperson|business executive|chief executive|investor|philanthropist|industrialist/i, "Entrepreneurship"],
  [/mathematic|statistician/i, "Mathematics"],
  [/software engineer|software developer|software architect|programmer/i, "Software Engineering"],
  [/human[–-]computer interaction|user interface|interaction design|graphical user interface/i, "Human-Computer Interaction"],
];

/** Maps fields of work and occupations to the site's field tags, most specific source first. */
export function fieldsFromLabels(labels: string[]): Field[] {
  const found: Field[] = [];
  for (const label of labels) {
    for (const [rule, field] of FIELD_RULES) {
      if (rule.test(label) && !found.includes(field)) found.push(field);
    }
  }
  return found.filter((f) => (FIELDS as readonly string[]).includes(f)).slice(0, 4);
}

/** Best-known honours first; the rest keep Wikidata's order. */
const AWARD_RANK = [
  /^Turing Award$/i,
  /Nobel Prize/i,
  /Kyoto Prize/i,
  /Millennium Technology Prize/i,
  /Japan Prize/i,
  /Queen Elizabeth Prize for Engineering/i,
  /IEEE Medal of Honor/i,
  /National Medal of (Technology|Science)/i,
  /Presidential Medal of Freedom/i,
  /Charles Stark Draper Prize/i,
  /Marconi Prize/i,
  /Fields Medal|Abel Prize/i,
  /Computer Pioneer Award/i,
  /Fellow of the Royal Society|Royal Fellow/i,
  /Order of Merit|Knight|Order of the British Empire/i,
  /Computer History Museum Fellow/i,
  /National Inventors Hall of Fame|Internet Hall of Fame/i,
];

export function rankAwards(labels: string[], max = 6): string[] {
  const rank = (label: string) => {
    const i = AWARD_RANK.findIndex((rx) => rx.test(label));
    return i === -1 ? AWARD_RANK.length : i;
  };
  return [...new Set(labels.map((l) => l.trim()).filter((l) => l.length >= 2 && l.length <= 100))]
    .map((label, order) => ({ label, order, rank: rank(label) }))
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
    .slice(0, max)
    .map((a) => a.label);
}

export function formatPlace(place: string, country: string): string {
  if (!place) return country;
  if (!country || place.toLowerCase().includes(country.toLowerCase())) return place;
  return `${place}, ${country}`;
}

export type WikidataEntity = {
  id: string;
  labels?: Record<string, { value: string }>;
  descriptions?: Record<string, { value: string }>;
  claims?: Claims;
  sitelinks?: Record<string, { url?: string }>;
};

/** Every item id whose English label is needed to describe a person. */
export function referencedIds(entity: WikidataEntity): string[] {
  return [
    ...new Set(["P19", "P101", "P106", "P166", "P800"].flatMap((p) => itemIds(entity.claims, p))),
  ];
}

/** Builds form values from an entity, the English labels of the items it references, and the birthplace's country. */
export function personFromEntity(
  entity: WikidataEntity,
  labels: Record<string, string>,
  country: string,
): Omit<WikidataPerson, "existing"> {
  const label = (id: string) => labels[id] ?? "";
  const labelsOf = (prop: string) => itemIds(entity.claims, prop).map(label).filter(Boolean);
  const notes: string[] = [];

  const date = (prop: string, what: string) => {
    const value = wikidataDate(claimValues(entity.claims, prop)[0]);
    if (value && "year" in value) notes.push(`Wikidata only gives the year of ${what} (${value.year}).`);
    return value && "date" in value ? value.date : "";
  };
  const born = date("P569", "birth");
  const died = date("P570", "death");
  if (!born && !notes.some((n) => n.includes("birth"))) notes.push("Wikidata has no date of birth for this person.");

  const place = label(itemIds(entity.claims, "P19")[0] ?? "");
  const image = claimValues(entity.claims, "P18").find((v): v is string => typeof v === "string") ?? null;
  const description = entity.descriptions?.en?.value ?? "";

  return {
    id: entity.id,
    name: (entity.labels?.en?.value ?? "").slice(0, 60),
    knownFor: knownForFrom(labelsOf("P800"), description),
    born,
    died,
    POB: formatPlace(place, country).slice(0, 100),
    fields: fieldsFromLabels([...labelsOf("P101"), ...labelsOf("P106"), ...labelsOf("P800"), description]),
    awards: rankAwards(labelsOf("P166")),
    sourceUrl: entity.sitelinks?.enwiki?.url ?? wikidataUrl(entity.id),
    image,
    notes,
  };
}

export const isHuman = (entity: WikidataEntity) => itemIds(entity.claims, "P31").includes("Q5");
