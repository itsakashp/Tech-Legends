/**
 * Fills a LOCAL database with the 18 legends, demo users, comments and favourites.
 *
 *   npm run seed              v2-shaped data
 *   npm run seed -- --legacy  v1-shaped data (no slugs/born/timestamps, pbkdf2 users) to rehearse migrate-v2
 *
 * Demo accounts (local development only): admin / ada_fan / turing_test, password "legends-demo-2026".
 * Refuses to run against anything but a local MongoDB unless --force is passed.
 */
import mongoose, { Types } from "mongoose";
import { dbConnect } from "../src/lib/db";
import { hashLegacyPbkdf2, hashPassword } from "../src/lib/auth/password";
import { slugify } from "../src/lib/slug";
import { Comment } from "../src/models/Comment";
import { Legend } from "../src/models/Legend";
import { RateLimit } from "../src/models/RateLimit";
import { User } from "../src/models/User";
import { FIELD_FIXES, LEGENDS } from "./data/legends";

const DEMO_PASSWORD = "legends-demo-2026";
const args = new Set(process.argv.slice(2));
const legacy = args.has("--legacy");
const url = process.env.MONGO_URL || "mongodb://localhost:27017/techLegends";

const COMMENTS: [string, string, string][] = [
  ["6197f0cbacbb330015f4c9e2", "ada_fan", "Every computer science course should start with his 1936 paper."],
  ["6197f0cbacbb330015f4c9e2", "turing_test", "The imitation game question is more relevant now than ever."],
  ["6197f34aacbb330015f4c9e6", "turing_test", "Two world-changing projects from one person. Linux and Git!"],
  ["61a1d6c145543800154993c7", "ada_fan", "Giving the Web away royalty-free was the best decision in tech history."],
  ["61a84d37707776001590cd03", "turing_test", "She saw general-purpose computing a century early."],
  ["61a1d80c45543800154993ca", "admin", "That quote about languages people complain about never gets old."],
  ["61a85bd5707776001590cd14", "ada_fan", "Unix, B, UTF-8 and Go. What a résumé."],
  ["621f3b173ec66f0016ec839a", "admin", "The GPL changed how software gets shared."],
  ["61a1d4b845543800154993c1", "turing_test", "Python was my first language. Thank you, Guido!"],
];

const FAVORITES: Record<string, string[]> = {
  admin: ["6197f0cbacbb330015f4c9e2", "61a1d6c145543800154993c7", "61a84d37707776001590cd03"],
  ada_fan: ["61a84d37707776001590cd03", "6197f34aacbb330015f4c9e6", "6197f0cbacbb330015f4c9e2"],
  turing_test: ["6197f0cbacbb330015f4c9e2", "61a1d4b845543800154993c1"],
};

async function main() {
  const host = new URL(url.replace(/^mongodb(\+srv)?:/, "http:")).hostname;
  if (!["localhost", "127.0.0.1", "mongo"].includes(host) && !args.has("--force")) {
    throw new Error(`Refusing to seed non-local database host "${host}". Pass --force if you really mean it.`);
  }
  await dbConnect(url);
  await Promise.all([Legend.deleteMany({}), Comment.deleteMany({}), User.deleteMany({}), RateLimit.deleteMany({})]);
  await mongoose.connection.collection("sessions").drop().catch(() => undefined);

  const users = new Map<string, Types.ObjectId>();
  for (const username of ["admin", "ada_fan", "turing_test"]) {
    const _id = new Types.ObjectId();
    users.set(username, _id);
    const creds = legacy ? await hashLegacyPbkdf2(DEMO_PASSWORD) : { passwordHash: await hashPassword(DEMO_PASSWORD) };
    await User.collection.insertOne({
      _id,
      username,
      email: `${username}@example.test`,
      ...creds,
      ...(legacy ? {} : { role: username === "admin" ? "admin" : "user", bio: "", favorites: [], createdAt: new Date(), updatedAt: new Date() }),
      __v: 0,
    });
  }

  const authors = ["admin", "ada_fan", "turing_test"];
  for (const [i, l] of LEGENDS.entries()) {
    const _id = new Types.ObjectId(l.id);
    const images = l.images.map((u) => ({ _id: new Types.ObjectId(), url: u, filename: `seed/${u.split("/").pop()}` }));
    const author = users.get(authors[i % authors.length]!)!;
    if (legacy) {
      // v1 shape, including the production typos the migration fixes.
      const fix = Object.entries(FIELD_FIXES).find(([id]) => id === l.id)?.[1];
      const legacyName = fix?.name ? "Mac Andreessen" : l.name;
      const legacyPOB = fix?.POB ? (l.id === "61a853ea707776001590cd0c" ? "Cedar Falls, Lowa, US" : "Soviet") : l.POB;
      const about = l.aboutFixes?.length ? `${l.aboutFixes[0]!.find} ${l.bio}` : l.bio;
      await Legend.collection.insertOne({ _id, name: legacyName, DOB: l.born, POB: legacyPOB, about, images, author, comments: [], __v: 0 });
    } else {
      await Legend.collection.insertOne({
        _id,
        name: l.name,
        slug: slugify(l.name),
        DOB: l.born,
        born: new Date(`${l.born}T00:00:00Z`),
        ...(l.died ? { died: new Date(`${l.died}T00:00:00Z`) } : {}),
        POB: l.POB,
        about: l.bio,
        knownFor: l.knownFor,
        fields: l.fields,
        ...(l.quote ? { quote: l.quote, quoteSource: l.quoteSource } : {}),
        sourceUrl: l.sourceUrl,
        images,
        author,
        comments: [],
        featured: Boolean(l.featured),
        favoriteCount: 0,
        createdAt: _id.getTimestamp(),
        updatedAt: _id.getTimestamp(),
        __v: 0,
      });
    }
  }

  for (const [legendId, username, text] of COMMENTS) {
    const _id = new Types.ObjectId();
    const base = { _id, text, author: users.get(username)!, __v: 0 };
    await Comment.collection.insertOne(
      legacy ? base : { ...base, legend: new Types.ObjectId(legendId), createdAt: new Date(), updatedAt: new Date() },
    );
    await Legend.collection.updateOne({ _id: new Types.ObjectId(legendId) }, { $push: { comments: _id } } as never);
  }

  if (!legacy) {
    for (const [username, ids] of Object.entries(FAVORITES)) {
      const legendIds = ids.map((id) => new Types.ObjectId(id));
      await User.collection.updateOne({ _id: users.get(username)! }, { $set: { favorites: legendIds } });
      await Legend.collection.updateMany({ _id: { $in: legendIds } }, { $inc: { favoriteCount: 1 } });
    }
  }

  await Promise.all([Legend.syncIndexes(), Comment.syncIndexes(), User.syncIndexes(), RateLimit.syncIndexes()]);
  console.log(`Seeded ${LEGENDS.length} legends, ${COMMENTS.length} comments, ${users.size} users (${legacy ? "legacy v1" : "v2"} shape).`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
