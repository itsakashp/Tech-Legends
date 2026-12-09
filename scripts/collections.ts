/**
 * Adds the curated collections in scripts/data/collections.ts.
 *
 *   MONGO_URL=... npm run collections              dry run: prints what would change, writes nothing
 *   MONGO_URL=... npm run collections -- --apply   performs the changes
 *
 * Only creates collections that don't exist yet. Collections already in the database, including
 * curated ones edited by an admin on the site, are left alone. Legends that aren't in the
 * database are skipped.
 */
import mongoose from "mongoose";
import { collectionSchema } from "../src/lib/collections";
import { Collection } from "../src/models/Collection";
import { Legend } from "../src/models/Legend";
import { CURATED_COLLECTIONS } from "./data/collections";

const apply = process.argv.includes("--apply");
const url = process.env.MONGO_URL;

async function main() {
  if (!url) throw new Error("Set MONGO_URL");
  await mongoose.connect(url, { serverSelectionTimeoutMS: 15000 });
  console.log(`${apply ? "APPLYING" : "DRY RUN"} against ${mongoose.connection.name}`);

  const legends = await Legend.find({}, { slug: 1 }).lean<{ _id: mongoose.Types.ObjectId; slug?: string }[]>();
  const ids = new Map(legends.filter((l) => l.slug).map((l) => [l.slug!, l._id]));
  let added = 0;

  for (const raw of CURATED_COLLECTIONS) {
    const c = collectionSchema.parse(raw);
    if (await Collection.exists({ slug: c.slug })) {
      console.log(`  keep  ${c.slug} (already exists)`);
      continue;
    }
    const items = c.items.filter((i) => ids.has(i.slug));
    const missing = c.items.filter((i) => !ids.has(i.slug)).map((i) => i.slug);
    console.log(`  add   ${c.slug}: ${items.length} legends${missing.length ? ` (skipping missing: ${missing.join(", ")})` : ""}`);
    added++;
    if (apply) {
      await Collection.create({
        slug: c.slug,
        title: c.title,
        description: c.description,
        items: items.map((i) => ({ legend: ids.get(i.slug), note: i.note })),
      });
    }
  }

  console.log(`\n${added} to add.${apply ? "" : " Run again with --apply to write."}`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err instanceof Error ? err.message : err);
  await mongoose.disconnect();
  process.exit(1);
});
