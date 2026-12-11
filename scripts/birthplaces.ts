/**
 * Finds each legend's birthplace coordinates on Wikidata, for the birthplace map.
 *
 *   MONGO_URL=... npm run birthplaces              dry run: prints what it found, writes nothing
 *   MONGO_URL=... npm run birthplaces -- --apply   saves the coordinates (and Wikidata ids it matched)
 *
 * Legends that already have a Wikidata id use it. Others are searched by name, and only a result
 * that is a person born in the same year as the legend is accepted; anything ambiguous is skipped
 * and listed, so it can be fixed by hand. Legends that already have coordinates are left alone.
 */
import mongoose from "mongoose";
import { birthPlaceId, chooseMatch, coordinatesFrom, type Coords } from "../src/lib/birthplaces";
import type { WikidataEntity } from "../src/lib/wikidata";
import { Legend } from "../src/models/Legend";

const apply = process.argv.includes("--apply");
const url = process.env.MONGO_URL;
const API = "https://www.wikidata.org/w/api.php";
const HEADERS = { "user-agent": "TechLegends/1.0 (https://techlegends.onrender.com; birthplace map)" };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** One API call at a time, paced, retrying throttling (which Wikidata may report inside a 200 response). */
async function api<T>(params: Record<string, string>): Promise<T> {
  const query = new URLSearchParams({ format: "json", maxlag: "5", ...params });
  for (let attempt = 0; ; attempt++) {
    await sleep(attempt ? 2000 * attempt : 200);
    let failure = "network error";
    try {
      const res = await fetch(`${API}?${query}`, { headers: HEADERS, signal: AbortSignal.timeout(20000) });
      const body = res.ok ? ((await res.json()) as T & { error?: { code?: string } }) : null;
      if (body && !body.error) return body;
      failure = body?.error?.code ?? `HTTP ${res.status}`;
    } catch (err) {
      failure = (err as Error).name;
    }
    if (attempt >= 4) throw new Error(`Wikidata request failed: ${failure}`);
  }
}

async function entities(ids: string[], props = "claims"): Promise<Record<string, WikidataEntity>> {
  const out: Record<string, WikidataEntity> = {};
  for (let i = 0; i < ids.length; i += 50) {
    const res = await api<{ entities?: Record<string, WikidataEntity> }>({ action: "wbgetentities", props, ids: ids.slice(i, i + 50).join("|") });
    Object.assign(out, res.entities ?? {});
  }
  return out;
}

async function findPerson(name: string, year: number | null): Promise<string | null> {
  const res = await api<{ search?: { id: string }[] }>({ action: "wbsearchentities", language: "en", type: "item", limit: "7", search: name });
  const ids = (res.search ?? []).map((r) => r.id);
  return ids.length ? chooseMatch(Object.values(await entities(ids)), year) : null;
}

/** Checked by hand where the name search can't be sure (Wikidata gives LeCun's birth year as 1959). */
const OVERRIDES: Record<string, string> = { "yann-lecun": "Q3571662" };

type Row = { _id: mongoose.Types.ObjectId; name: string; slug?: string; born?: Date; DOB?: string; wikidataId?: string };

async function main() {
  if (!url) throw new Error("Set MONGO_URL");
  await mongoose.connect(url, { serverSelectionTimeoutMS: 15000 });
  console.log(`${apply ? "APPLYING" : "DRY RUN"} against ${mongoose.connection.name}`);

  const rows = await Legend.find({ "birthCoords.lat": { $exists: false } }, { name: 1, slug: 1, born: 1, DOB: 1, wikidataId: 1 }).lean<Row[]>();
  const found: { row: Row; qid: string; coords: Coords }[] = [];
  const skipped: string[] = [];

  // 1. Who is who on Wikidata.
  const qids = new Map<string, string>();
  for (const row of rows) {
    const born = row.born ?? (row.DOB ? new Date(row.DOB) : null);
    const year = born && !Number.isNaN(born.getTime()) ? born.getUTCFullYear() : null;
    const qid = row.wikidataId || (row.slug && OVERRIDES[row.slug]) || (await findPerson(row.name, year));
    if (qid) qids.set(String(row._id), qid);
    else skipped.push(`${row.name}: no single Wikidata person born in ${year ?? "an unknown year"}`);
  }

  // 2. Their birthplaces, then the birthplaces' coordinates.
  const people = await entities([...new Set(qids.values())]);
  const placeOf = new Map([...qids].map(([id, qid]) => [id, birthPlaceId(people[qid])]));
  const places = await entities([...new Set([...placeOf.values()].filter((p): p is string => Boolean(p)))]);
  for (const row of rows) {
    const qid = qids.get(String(row._id));
    if (!qid) continue;
    const place = placeOf.get(String(row._id));
    const coords = place ? coordinatesFrom(places[place]) : null;
    if (coords) found.push({ row, qid, coords });
    else skipped.push(`${row.name} (${qid}): no birthplace coordinates on Wikidata`);
  }

  for (const { row, qid, coords } of found) {
    console.log(`  ${row.name.padEnd(28)} ${qid.padEnd(11)} ${coords.lat}, ${coords.lng}`);
    if (apply) {
      await Legend.updateOne(
        { _id: row._id },
        { $set: { birthCoords: coords, ...(row.wikidataId ? {} : { wikidataId: qid }) } },
      );
    }
  }
  if (skipped.length) console.log(`\nSkipped ${skipped.length}:\n  ${skipped.join("\n  ")}`);
  console.log(`\n${found.length} to ${apply ? "save (saved)" : "save"}, ${skipped.length} skipped, ${rows.length} checked.`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
