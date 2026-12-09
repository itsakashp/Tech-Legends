import "server-only";
import { Types } from "mongoose";
import { pickDaily } from "@/lib/daily-game";
import { dbConnect } from "@/lib/db";
import { getTimeline } from "@/lib/queries";
import { DailyPuzzle } from "@/models/DailyPuzzle";
import { Legend } from "@/models/Legend";

export type DailyLegend = {
  id: string;
  slug: string;
  name: string;
  born: string | null;
  died: string | null;
  POB: string;
  knownFor: string;
  fields: string[];
  image: string;
  quote: string;
  about: string;
};

/** Days a legend is kept out of the rotation after being the answer. */
const COOLDOWN_DAYS = 60;

/** The answer for a day, choosing (and storing) one the first time the day is played. */
export async function getDailyLegend(day: number): Promise<DailyLegend | null> {
  await dbConnect();
  const timeline = await getTimeline();
  // Playable legends need a portrait and enough facts for every clue.
  const playable = timeline.filter((l) => l.image && l.born && l.knownFor && l.fields.length > 0);
  if (playable.length === 0) return null;
  const ids = new Set(playable.map((l) => l.id));

  let stored = await DailyPuzzle.findOne({ day }).lean<{ legend: Types.ObjectId }>();
  if (!stored || !ids.has(String(stored.legend))) {
    const recent = await DailyPuzzle.find({ day: { $gte: day - COOLDOWN_DAYS, $lt: day } })
      .select("legend")
      .lean<{ legend: Types.ObjectId }[]>();
    const pick = pickDaily(
      day,
      [...ids].sort(),
      recent.map((r) => String(r.legend)),
    )!;
    try {
      stored = await DailyPuzzle.findOneAndUpdate(
        { day },
        stored ? { $set: { legend: pick } } : { $setOnInsert: { legend: pick } },
        { upsert: true, returnDocument: "after" },
      ).lean<{ legend: Types.ObjectId }>();
    } catch (err) {
      // Another request created the day at the same moment: use theirs.
      if ((err as { code?: number }).code !== 11000) throw err;
      stored = await DailyPuzzle.findOne({ day }).lean<{ legend: Types.ObjectId }>();
    }
  }

  const card = playable.find((l) => l.id === String(stored!.legend));
  if (!card) return null;
  const doc = await Legend.findById(card.id).select("about quote").lean<{ about?: string; quote?: string }>();
  return {
    id: card.id,
    slug: card.slug,
    name: card.name,
    born: card.born,
    died: card.died,
    POB: card.POB,
    knownFor: card.knownFor,
    fields: card.fields,
    image: card.image!,
    quote: doc?.quote ?? "",
    about: doc?.about ?? "",
  };
}
