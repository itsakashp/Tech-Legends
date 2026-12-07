/**
 * Upgrades a v1 (Express) database to the v2 shape. Additive and idempotent: it only fills in missing
 * fields and fixes a few known typos, so the v1 app keeps working against the migrated data.
 *
 *   MONGO_URL=... npm run migrate              dry run: prints every change, writes nothing
 *   MONGO_URL=... npm run migrate -- --apply   performs the changes
 *
 * ADMIN_USERNAMES (comma-separated) marks those accounts as admins.
 */
import mongoose, { Types } from "mongoose";
import { slugify, RESERVED_SLUGS } from "../src/lib/slug";
import { Comment } from "../src/models/Comment";
import { Legend } from "../src/models/Legend";
import { RateLimit } from "../src/models/RateLimit";
import { User } from "../src/models/User";
import { FIELD_FIXES, LEGENDS } from "./data/legends";

const apply = process.argv.includes("--apply");
const url = process.env.MONGO_URL;
const admins = new Set((process.env.ADMIN_USERNAMES ?? "").split(",").map((s) => s.trim()).filter(Boolean));

type Doc = Record<string, unknown> & { _id: Types.ObjectId };
type Op = { updateOne: { filter: { _id: Types.ObjectId }; update: { $set: Record<string, unknown> } } };

const changes: string[] = [];
function plan(ops: Op[], label: string, doc: Doc, set: Record<string, unknown>) {
  if (Object.keys(set).length === 0) return;
  ops.push({ updateOne: { filter: { _id: doc._id }, update: { $set: set } } });
  const shown = Object.entries(set)
    .map(([k, v]) => `${k}=${typeof v === "string" ? JSON.stringify(v.length > 50 ? `${v.slice(0, 50)}…` : v) : v instanceof Date ? v.toISOString().slice(0, 10) : JSON.stringify(v)}`)
    .join(", ");
  changes.push(`  ${label}: ${shown}`);
}

const missing = (doc: Doc, key: string) => doc[key] === undefined || doc[key] === null;

async function main() {
  if (!url) throw new Error("Set MONGO_URL to the database you want to migrate.");
  await mongoose.connect(url, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection;
  console.log(`Connected to ${db.host}/${db.name} (${apply ? "APPLY" : "dry run"})\n`);

  const enrichment = new Map(LEGENDS.map((l) => [l.id, l]));
  const legends = (await Legend.collection.find({}).toArray()) as Doc[];
  const usedSlugs = new Set(legends.map((l) => l.slug).filter((s): s is string => typeof s === "string"));
  const commentLegend = new Map<string, Types.ObjectId>();

  const legendOps: Op[] = [];
  for (const doc of legends) {
    const id = String(doc._id);
    const set: Record<string, unknown> = {};
    const fix = FIELD_FIXES[id];
    const known = enrichment.get(id);

    if (fix?.name && doc.name === "Mac Andreessen") set.name = fix.name;
    if (fix?.POB && (doc.POB === "Cedar Falls, Lowa, US" || doc.POB === "Soviet")) set.POB = fix.POB;
    for (const f of known?.aboutFixes ?? []) {
      if (typeof doc.about === "string" && doc.about.includes(f.find)) set.about = doc.about.replace(f.find, f.replace);
    }

    if (missing(doc, "slug")) {
      const base = slugify(String(set.name ?? doc.name ?? "legend"));
      let slug = base;
      for (let n = 2; usedSlugs.has(slug) || RESERVED_SLUGS.has(slug); n++) slug = `${base}-${n}`;
      usedSlugs.add(slug);
      set.slug = slug;
    }
    if (missing(doc, "born") && typeof doc.DOB === "string" && !Number.isNaN(Date.parse(doc.DOB))) {
      set.born = new Date(`${doc.DOB.slice(0, 10)}T00:00:00Z`);
    }
    if (missing(doc, "createdAt")) set.createdAt = doc._id.getTimestamp();
    if (missing(doc, "updatedAt")) set.updatedAt = doc._id.getTimestamp();
    if (missing(doc, "featured")) set.featured = false;
    if (missing(doc, "favoriteCount")) set.favoriteCount = 0;

    if (known) {
      if (missing(doc, "knownFor")) set.knownFor = known.knownFor;
      if (missing(doc, "fields") || (Array.isArray(doc.fields) && doc.fields.length === 0)) set.fields = known.fields;
      if (missing(doc, "died") && known.died) set.died = new Date(`${known.died}T00:00:00Z`);
      if (missing(doc, "sourceUrl")) set.sourceUrl = known.sourceUrl;
      if (missing(doc, "quote") && known.quote) {
        set.quote = known.quote;
        set.quoteSource = known.quoteSource;
      }
    } else if (missing(doc, "fields")) {
      set.fields = [];
    }

    for (const c of (doc.comments as Types.ObjectId[] | undefined) ?? []) commentLegend.set(String(c), doc._id);
    plan(legendOps, `legend ${String(set.name ?? doc.name)}`, doc, set);
  }

  const commentOps: Op[] = [];
  for (const doc of (await Comment.collection.find({}).toArray()) as Doc[]) {
    const set: Record<string, unknown> = {};
    const legend = commentLegend.get(String(doc._id));
    if (missing(doc, "legend") && legend) set.legend = legend;
    if (missing(doc, "createdAt")) set.createdAt = doc._id.getTimestamp();
    if (missing(doc, "updatedAt")) set.updatedAt = doc._id.getTimestamp();
    plan(commentOps, `comment ${String(doc._id)}`, doc, set);
  }

  const userOps: Op[] = [];
  for (const doc of (await User.collection.find({}).toArray()) as Doc[]) {
    const set: Record<string, unknown> = {};
    const username = String(doc.username);
    if (admins.has(username) && doc.role !== "admin") set.role = "admin";
    else if (missing(doc, "role")) set.role = "user";
    if (missing(doc, "favorites")) set.favorites = [];
    if (missing(doc, "bio")) set.bio = "";
    if (missing(doc, "createdAt")) set.createdAt = doc._id.getTimestamp();
    if (missing(doc, "updatedAt")) set.updatedAt = doc._id.getTimestamp();
    plan(userOps, `user @${username}`, doc, set);
  }

  console.log(changes.length ? changes.join("\n") : "  Nothing to change: the database is already on v2.");
  console.log(`\n${legendOps.length} legends, ${commentOps.length} comments, ${userOps.length} users to update.`);

  if (!apply) {
    console.log("\nDry run only. Re-run with --apply to write these changes.");
    return;
  }
  if (legendOps.length) await Legend.collection.bulkWrite(legendOps);
  if (commentOps.length) await Comment.collection.bulkWrite(commentOps);
  if (userOps.length) await User.collection.bulkWrite(userOps);
  // createIndexes only adds missing indexes; it never drops existing ones.
  await Promise.all([Legend.createIndexes(), Comment.createIndexes(), User.createIndexes(), RateLimit.createIndexes()]);
  console.log("\nMigration applied.");
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
