"use server";

import { getCurrentUser, type CurrentUser } from "@/lib/auth/session";
import { dbConnect } from "@/lib/db";
import { commonsPageUrl, fetchCommonsPortrait } from "@/lib/images/commons";
import { storeImage, UploadError } from "@/lib/images/storage";
import { signCredit, signUpload } from "@/lib/images/token";
import { rateLimit } from "@/lib/rate-limit";
import type { ActionResult, LegendImage } from "@/lib/types";
import { isWikidataId, parseWikidataQuery, type WikidataMatch, type WikidataPerson } from "@/lib/wikidata";
import { fetchPerson, findPeople, NotAPersonError } from "@/lib/wikidata-fetch";
import { Legend } from "@/models/Legend";

const UNREACHABLE = "Wikidata didn't answer. Try again in a moment.";

async function signedInWithinLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<{ ok: true; user: CurrentUser } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in to use Wikidata auto-fill." };
  if (!(await rateLimit(`${key}:${user.id}`, limit, windowSeconds))) {
    return { ok: false, error: "That's a lot of lookups. Please wait a few minutes." };
  }
  return { ok: true, user };
}

/** Search by name, or resolve a Wikidata/Wikipedia link to its item. */
export async function findOnWikidata(input: string): Promise<ActionResult<WikidataMatch[]>> {
  const query = parseWikidataQuery(String(input ?? ""));
  if (!query) return { ok: false, error: "Type a name, or paste a Wikipedia or Wikidata link." };
  const auth = await signedInWithinLimit("wikidata", 60, 10 * 60);
  if (!auth.ok) return auth;
  try {
    return { ok: true, data: await findPeople(query) };
  } catch {
    return { ok: false, error: UNREACHABLE };
  }
}

/** The facts Wikidata has about one person, plus any legend already linked to them. */
export async function loadFromWikidata(id: string): Promise<ActionResult<WikidataPerson>> {
  if (!isWikidataId(String(id))) return { ok: false, error: "That isn't a Wikidata item id." };
  const auth = await signedInWithinLimit("wikidata", 60, 10 * 60);
  if (!auth.ok) return auth;

  let person: Awaited<ReturnType<typeof fetchPerson>>;
  try {
    person = await fetchPerson(id);
  } catch (err) {
    return { ok: false, error: err instanceof NotAPersonError ? err.message : UNREACHABLE };
  }
  if (!person) return { ok: false, error: "Wikidata has no item with that id." };

  await dbConnect();
  const existing = await Legend.findOne({ $or: [{ wikidataId: id }, ...(person.name ? [{ name: person.name }] : [])] })
    .collation({ locale: "en", strength: 2 })
    .select("slug name")
    .lean<{ _id: unknown; slug?: string; name: string }>();
  return {
    ok: true,
    data: {
      ...person,
      existing: existing ? { id: String(existing._id), slug: existing.slug || String(existing._id), name: existing.name } : null,
    },
  };
}

/** Stores a Commons photo for the legend form, with a server-made credit the user can't alter. */
export async function importCommonsPhoto(
  file: string,
): Promise<ActionResult<LegendImage & { token: string; creditToken: string }>> {
  const name = String(file ?? "").trim();
  if (!name || name.length > 240) return { ok: false, error: "Missing photo name." };
  const auth = await signedInWithinLimit("commons-photo", 20, 60 * 60);
  if (!auth.ok) return auth;

  try {
    const photo = await fetchCommonsPortrait(name);
    const stored = await storeImage(new File([photo.bytes as BlobPart], `portrait.${photo.ext}`, { type: photo.mime }));
    const creditUrl = photo.pageUrl || commonsPageUrl(name);
    return {
      ok: true,
      data: {
        ...stored,
        credit: photo.credit,
        creditUrl,
        token: signUpload(auth.user.id, stored.filename, stored.url),
        creditToken: signCredit(auth.user.id, stored.filename, photo.credit, creditUrl),
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof UploadError ? err.message : "Couldn't download that photo from Wikimedia Commons." };
  }
}
