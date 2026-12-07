/**
 * Applies the curated legend content in scripts/data/curation.ts.
 *
 *   MONGO_URL=... npm run curate              dry run: prints every change, writes nothing
 *   MONGO_URL=... npm run curate -- --apply   performs the changes
 *   ... -- --apply --force                    re-applies to legends already curated (overwrites later edits)
 *
 * For each curated legend it corrects facts, rewrites the bio, renames where needed (old slugs keep
 * redirecting) and adds a credited Wikimedia Commons portrait. Legends that don't exist yet are created,
 * credited to CURATION_AUTHOR. Portraits are stored in Cloudinary (CLOUDINARY_* required for a non-local
 * database) or, against a local database without Cloudinary, on local disk like normal dev uploads.
 */
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import mongoose, { Types } from "mongoose";
import { Legend } from "../src/models/Legend";
import { User } from "../src/models/User";
import { CURATED, CURATION_AUTHOR, CURATION_VERSION, type CuratedLegend } from "./data/curation";

const args = new Set(process.argv.slice(2));
const apply = args.has("--apply");
const force = args.has("--force");
const url = process.env.MONGO_URL;
const UA = "TechLegendsCuration/1.0 (https://techlegends.onrender.com)";

const cloudinaryReady = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET,
);

type StoredImage = { url: string; filename: string; credit: string; creditUrl: string };
type LegendRow = {
  _id: Types.ObjectId;
  name: string;
  slug?: string;
  previousSlugs?: string[];
  DOB?: string;
  born?: Date;
  died?: Date;
  POB?: string;
  about?: string;
  knownFor?: string;
  fields?: string[];
  quote?: string;
  quoteSource?: string;
  sourceUrl?: string;
  featured?: boolean;
  images?: { url: string; filename: string; credit?: string; creditUrl?: string }[];
  curation?: number;
};

const commonsPage = (file: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, "_"))}`;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const sameDay = (a: Date | undefined, b: string | undefined) =>
  (a ? new Date(a).toISOString().slice(0, 10) : undefined) === b;

function isLocalDatabase(mongoUrl: string) {
  const host = new URL(mongoUrl.replace(/^mongodb(\+srv)?:/, "http:")).hostname;
  return ["localhost", "127.0.0.1", "mongo"].includes(host);
}

/** Resolves a Commons file to a ~1600px rendition and downloads it. */
async function downloadCommons(file: string): Promise<{ bytes: Buffer; ext: "jpg" | "png" }> {
  const api =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url&iiurlwidth=1600&titles=" +
    encodeURIComponent(`File:${file}`);
  const info = (await (await fetch(api, { headers: { "User-Agent": UA } })).json()) as {
    query: { pages: Record<string, { imageinfo?: { thumburl?: string; url: string }[] }> };
  };
  const ii = Object.values(info.query.pages)[0]?.imageinfo?.[0];
  if (!ii) throw new Error(`Commons file not found: ${file}`);
  const res = await fetch(ii.thumburl ?? ii.url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`Download failed (${res.status}) for ${file}`);
  const type = res.headers.get("content-type") ?? "";
  if (!/^image\/(jpeg|png)/.test(type)) throw new Error(`Unexpected content type ${type} for ${file}`);
  return { bytes: Buffer.from(await res.arrayBuffer()), ext: type.includes("png") ? "png" : "jpg" };
}

async function storePortrait(entry: CuratedLegend, localDb: boolean): Promise<StoredImage> {
  const portrait = entry.portrait!;
  const { bytes, ext } = await downloadCommons(portrait.file);
  const credit = { credit: portrait.credit, creditUrl: commonsPage(portrait.file) };
  if (cloudinaryReady) {
    const result = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { public_id: `Tech-Legends/commons/${entry.slug}`, overwrite: true, resource_type: "image" },
          (err, res) => (err || !res ? reject(err ?? new Error("Upload failed")) : resolve(res)),
        )
        .end(bytes);
    });
    return { url: result.secure_url, filename: result.public_id, ...credit };
  }
  if (!localDb) throw new Error("Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to store portraits.");
  const name = `${randomUUID()}.${ext}`;
  const dir = path.join(process.cwd(), ".uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), bytes);
  return { url: `/media/${name}`, filename: `local/${name}`, ...credit };
}

function factChanges(doc: LegendRow | null, e: CuratedLegend): Record<string, unknown> {
  const set: Record<string, unknown> = {};
  const want: Record<string, unknown> = {
    name: e.name,
    POB: e.POB,
    knownFor: e.knownFor,
    fields: e.fields,
    sourceUrl: e.sourceUrl,
    about: e.bio,
    DOB: e.born,
    featured: Boolean(e.featured),
    ...(e.quote ? { quote: e.quote, quoteSource: e.quoteSource } : {}),
  };
  for (const [key, value] of Object.entries(want)) {
    const current = doc?.[key as keyof LegendRow];
    if (JSON.stringify(current ?? null) !== JSON.stringify(value)) set[key] = value;
  }
  if (!sameDay(doc?.born, e.born)) set.born = day(e.born);
  if (e.died && !sameDay(doc?.died, e.died)) set.died = day(e.died);
  return set;
}

function describe(set: Record<string, unknown>, doc: LegendRow | null) {
  return Object.entries(set)
    .map(([k, v]) => {
      if (k === "about") return `bio ${doc?.about?.length ?? 0}→${String(v).length} chars`;
      const before = doc?.[k as keyof LegendRow];
      const show = (x: unknown) =>
        x instanceof Date ? x.toISOString().slice(0, 10) : JSON.stringify(x)?.slice(0, 60) ?? "∅";
      return doc && before !== undefined ? `${k} ${show(before)} → ${show(v)}` : `${k}=${show(v)}`;
    })
    .join("; ");
}

async function main() {
  if (!url) throw new Error("Set MONGO_URL to the database you want to curate.");
  const localDb = isLocalDatabase(url);
  if (cloudinaryReady) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
  } else if (apply && !localDb && CURATED.some((e) => e.portrait)) {
    throw new Error("Cloudinary credentials are required to apply portraits to a non-local database.");
  }

  await mongoose.connect(url, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection;
  console.log(`Connected to ${db.host}/${db.name} (${apply ? "APPLY" : "dry run"}${force ? ", force" : ""})`);
  console.log(`Portraits go to ${cloudinaryReady ? "Cloudinary" : localDb ? "local disk (.uploads)" : "nowhere: dry run only"}\n`);

  const author = await User.findOne({ username: CURATION_AUTHOR }).select("_id").lean();
  const plannedSlugs = new Set<string>();
  let updates = 0;
  let creates = 0;
  let skipped = 0;
  let photos = 0;

  for (const entry of CURATED) {
    const doc = (
      entry.id
        ? await Legend.findById(entry.id).lean<LegendRow>()
        : await Legend.findOne({ $or: [{ slug: entry.slug }, { name: entry.name }] })
            .collation({ locale: "en", strength: 2 })
            .lean<LegendRow>()
    ) as LegendRow | null;

    if (entry.id && !doc) {
      console.log(`  ! ${entry.name}: production legend ${entry.id} not found, skipped`);
      skipped++;
      continue;
    }
    if (doc && (doc.curation ?? 0) >= CURATION_VERSION && !force) {
      skipped++;
      continue;
    }

    const set = factChanges(doc, entry);
    let renamed: string | null = null;
    if ((doc?.slug ?? null) !== entry.slug) {
      const clash = await Legend.findOne({ slug: entry.slug, ...(doc ? { _id: { $ne: doc._id } } : {}) }).select("_id").lean();
      if (clash || plannedSlugs.has(entry.slug)) throw new Error(`Slug "${entry.slug}" is already used by another legend.`);
      set.slug = entry.slug;
      if (doc?.slug) renamed = doc.slug;
    }
    plannedSlugs.add(entry.slug);

    const hasPortrait = entry.portrait && (doc?.images ?? []).some((img) => img.creditUrl === commonsPage(entry.portrait!.file));
    const needsPortrait = Boolean(entry.portrait && !hasPortrait);
    const placement = entry.portrait?.placement ?? "cover";

    const notes = [describe(set, doc)];
    if (renamed) notes.push(`old URL /legends/${renamed} will redirect`);
    if (needsPortrait) notes.push(`+ ${placement} photo (${entry.portrait!.credit})`);
    console.log(`  ${doc ? "~" : "+"} ${entry.name}: ${notes.filter(Boolean).join("; ") || "facts unchanged"}`);

    if (!doc && !author) {
      throw new Error(`Author account "${CURATION_AUTHOR}" not found; it is needed to credit new legends.`);
    }

    if (!apply) {
      if (doc) updates++;
      else creates++;
      if (needsPortrait) photos++;
      continue;
    }

    const images = [...(doc?.images ?? [])];
    if (needsPortrait) {
      const stored = await storePortrait(entry, localDb);
      if (placement === "gallery") images.push(stored);
      else images.unshift(stored);
      photos++;
    }

    if (doc) {
      await Legend.updateOne(
        { _id: doc._id },
        {
          $set: { ...set, images, curation: CURATION_VERSION },
          ...(renamed ? { $addToSet: { previousSlugs: renamed } } : {}),
        },
      );
      updates++;
    } else {
      await Legend.create({
        ...set,
        slug: entry.slug,
        images,
        author: author!._id,
        comments: [],
        favoriteCount: 0,
        curation: CURATION_VERSION,
      });
      creates++;
    }
  }

  console.log(
    `\n${updates} legends to update, ${creates} to create, ${photos} photos to add, ${skipped} already curated or missing.`,
  );
  if (!apply) console.log("\nDry run only. Re-run with --apply to write these changes.");
  else {
    await Legend.createIndexes();
    console.log("\nCuration applied.");
  }
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
