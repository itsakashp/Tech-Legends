import "server-only";
import { fetchWithRetry } from "@/lib/images/commons";
import {
  isHuman,
  isWikidataId,
  itemIds,
  personFromEntity,
  referencedIds,
  type WikidataEntity,
  type WikidataMatch,
  type WikidataPerson,
  type WikidataQuery,
} from "@/lib/wikidata";

/**
 * Wikidata and Wikipedia lookups. Every request goes to a fixed Wikimedia host built here, never to
 * a URL taken from user input.
 */
const API = "https://www.wikidata.org/w/api.php";

async function getJson<T>(url: string): Promise<T> {
  return (await (await fetchWithRetry(url, 2, 10000)).json()) as T;
}

async function getEntities(ids: string[], props: string): Promise<Record<string, WikidataEntity & { missing?: string }>> {
  const out: Record<string, WikidataEntity & { missing?: string }> = {};
  // The API takes at most 50 ids per request.
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    const res = await getJson<{ entities?: typeof out }>(
      `${API}?action=wbgetentities&format=json&languages=en&sitefilter=enwiki&props=${props}&ids=${batch.join("|")}`,
    );
    Object.assign(out, res.entities ?? {});
  }
  return out;
}

async function labelsFor(ids: string[]): Promise<Record<string, string>> {
  if (ids.length === 0) return {};
  const entities = await getEntities(ids, "labels");
  return Object.fromEntries(
    Object.entries(entities)
      .map(([id, e]) => [id, e.labels?.en?.value ?? ""] as const)
      .filter(([, label]) => label),
  );
}

async function itemForArticle(lang: string, title: string): Promise<string | null> {
  const res = await getJson<{ query?: { pages?: Record<string, { pageprops?: { wikibase_item?: string } }> } }>(
    `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&prop=pageprops&ppprop=wikibase_item&redirects=1` +
      `&titles=${encodeURIComponent(title)}`,
  );
  const id = Object.values(res.query?.pages ?? {})[0]?.pageprops?.wikibase_item;
  return id && isWikidataId(id) ? id : null;
}

/** People matching a name, or the single item a link points to. */
export async function findPeople(query: WikidataQuery): Promise<WikidataMatch[]> {
  if (query.kind === "search") {
    const res = await getJson<{ search?: { id: string; label?: string; description?: string }[] }>(
      `${API}?action=wbsearchentities&format=json&language=en&uselang=en&type=item&limit=7&search=${encodeURIComponent(query.text)}`,
    );
    return (res.search ?? [])
      .filter((r) => isWikidataId(r.id))
      .map((r) => ({ id: r.id, label: r.label ?? r.id, description: r.description ?? "" }));
  }
  const id = query.kind === "id" ? query.id : await itemForArticle(query.lang, query.title);
  if (!id) return [];
  const entity = (await getEntities([id], "labels|descriptions"))[id];
  if (!entity || entity.missing !== undefined) return [];
  return [{ id, label: entity.labels?.en?.value ?? id, description: entity.descriptions?.en?.value ?? "" }];
}

export class NotAPersonError extends Error {}

/** Everything the legend form can use from one Wikidata item. */
export async function fetchPerson(id: string): Promise<Omit<WikidataPerson, "existing"> | null> {
  const entity = (await getEntities([id], "labels|descriptions|claims|sitelinks/urls"))[id];
  if (!entity || entity.missing !== undefined) return null;
  if (!isHuman(entity)) throw new NotAPersonError("That Wikidata item isn't a person.");

  const place = itemIds(entity.claims, "P19")[0];
  const countryId = place
    ? itemIds(
        (
          await getJson<{ claims?: WikidataEntity["claims"] }>(
            `${API}?action=wbgetclaims&format=json&property=P17&entity=${place}`,
          )
        ).claims,
        "P17",
      )[0]
    : undefined;

  const labels = await labelsFor([...referencedIds(entity), ...(countryId ? [countryId] : [])]);
  return personFromEntity(entity, labels, countryId ? (labels[countryId] ?? "") : "");
}
