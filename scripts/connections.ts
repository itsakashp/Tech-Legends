/**
 * Adds the curated connections in scripts/data/connections.ts.
 *
 *   MONGO_URL=... npm run connections              dry run: prints what would change, writes nothing
 *   MONGO_URL=... npm run connections -- --apply   performs the changes
 *
 * Idempotent: existing connections are kept, notes on curated ones are refreshed, and connections
 * people added on the site are never touched. Legends that aren't in the database are skipped.
 */
import mongoose from "mongoose";
import { normalizeEdge } from "../src/lib/connections";
import { Connection } from "../src/models/Connection";
import { Legend } from "../src/models/Legend";
import { CURATED_CONNECTIONS } from "./data/connections";

const apply = process.argv.includes("--apply");
const url = process.env.MONGO_URL;

async function main() {
  if (!url) throw new Error("Set MONGO_URL");
  await mongoose.connect(url, { serverSelectionTimeoutMS: 15000 });
  console.log(`${apply ? "APPLYING" : "DRY RUN"} against ${mongoose.connection.name}`);

  const legends = await Legend.find({}, { slug: 1 }).lean<{ _id: mongoose.Types.ObjectId; slug?: string }[]>();
  const ids = new Map(legends.filter((l) => l.slug).map((l) => [l.slug!, String(l._id)]));
  const counts = { added: 0, updated: 0, unchanged: 0, skipped: 0 };

  for (const c of CURATED_CONNECTIONS) {
    const from = ids.get(c.from);
    const to = ids.get(c.to);
    if (!from || !to) {
      counts.skipped++;
      console.log(`  skip  ${c.from} → ${c.to}: ${[!from && c.from, !to && c.to].filter(Boolean).join(", ")} not found`);
      continue;
    }
    const edge = normalizeEdge(c.kind, from, to);
    const existing = await Connection.findOne(edge).lean();
    if (!existing) {
      counts.added++;
      console.log(`  add   ${c.from} ${c.kind} ${c.to}`);
      if (apply) await Connection.create({ ...edge, note: c.note });
    } else if (!existing.author && existing.note !== c.note) {
      counts.updated++;
      console.log(`  note  ${c.from} ${c.kind} ${c.to}`);
      if (apply) await Connection.updateOne({ _id: existing._id }, { $set: { note: c.note } });
    } else {
      counts.unchanged++;
    }
  }

  console.log(
    `\n${counts.added} to add, ${counts.updated} notes to refresh, ${counts.unchanged} unchanged, ${counts.skipped} skipped.` +
      (apply ? "" : " Run again with --apply to write."),
  );
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err instanceof Error ? err.message : err);
  await mongoose.disconnect();
  process.exit(1);
});
