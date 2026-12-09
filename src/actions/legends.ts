"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canModify } from "@/lib/auth/guards";
import { getCurrentUser } from "@/lib/auth/session";
import { dbConnect, isObjectId } from "@/lib/db";
import { deleteStoredImages } from "@/lib/images/storage";
import { verifyCredit, verifyUpload } from "@/lib/images/token";
import { uniqueSlug } from "@/lib/slug";
import type { ActionResult } from "@/lib/types";
import { fieldErrors, legendSchema } from "@/lib/validation";
import { Comment } from "@/models/Comment";
import { Connection } from "@/models/Connection";
import { Legend } from "@/models/Legend";
import { Report } from "@/models/Report";
import { User } from "@/models/User";

export type LegendFormState = ActionResult;

function readForm(formData: FormData) {
  let images: unknown = [];
  try {
    images = JSON.parse(String(formData.get("images") ?? "[]"));
  } catch {
    images = [];
  }
  return {
    name: String(formData.get("name") ?? ""),
    born: String(formData.get("born") ?? ""),
    died: String(formData.get("died") ?? ""),
    POB: String(formData.get("POB") ?? ""),
    knownFor: String(formData.get("knownFor") ?? ""),
    fields: formData.getAll("fields").map(String),
    about: String(formData.get("about") ?? ""),
    quote: String(formData.get("quote") ?? ""),
    quoteSource: String(formData.get("quoteSource") ?? ""),
    sourceUrl: String(formData.get("sourceUrl") ?? ""),
    awards: String(formData.get("awards") ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
    wikidataId: String(formData.get("wikidataId") ?? ""),
    images,
  };
}

/** Creates a legend (no `id` in the form) or updates one the user may modify. */
export async function saveLegend(_prev: LegendFormState, formData: FormData): Promise<LegendFormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Your session expired. Sign in again to save." };

  const parsed = legendSchema.safeParse(readForm(formData));
  if (!parsed.success) {
    return { ok: false, error: "Some fields need attention.", fieldErrors: fieldErrors(parsed.error) };
  }
  const input = parsed.data;
  await dbConnect();

  const id = String(formData.get("id") ?? "");
  const existing = id ? (isObjectId(id) ? await Legend.findById(id) : null) : null;
  if (id && !existing) return { ok: false, error: "This legend no longer exists." };
  if (existing && !canModify(user, existing.author)) return { ok: false, error: "You can only edit legends you posted." };

  // Images already on this legend may be kept; anything new must carry this user's upload receipt.
  const current = new Map((existing?.images ?? []).map((img) => [img.filename, img.url]));
  const credits = new Map(
    (existing?.images ?? []).filter((img) => img.credit).map((img) => [img.filename, { credit: img.credit, creditUrl: img.creditUrl }]),
  );
  for (const img of input.images) {
    const known = current.get(img.filename) === img.url;
    if (!known && !verifyUpload(user.id, img.filename, img.url, img.token)) {
      return { ok: false, error: "One of the images couldn't be verified. Remove it and upload it again." };
    }
  }

  const duplicate = await Legend.findOne({ name: input.name, ...(existing ? { _id: { $ne: existing._id } } : {}) })
    .collation({ locale: "en", strength: 2 })
    .select("slug")
    .lean();
  if (duplicate) {
    return { ok: false, error: "A legend with this name already exists.", fieldErrors: { name: ["Already on Tech Legends"] } };
  }

  const fields = {
    name: input.name,
    born: new Date(`${input.born}T00:00:00Z`),
    DOB: input.born, // keeps the v1 field meaningful for rollback
    died: input.died ? new Date(`${input.died}T00:00:00Z`) : undefined,
    POB: input.POB,
    knownFor: input.knownFor,
    fields: input.fields,
    about: input.about,
    quote: input.quote,
    quoteSource: input.quoteSource,
    sourceUrl: input.sourceUrl,
    awards: input.awards.length ? input.awards : undefined,
    wikidataId: input.wikidataId,
    // Admins edit photo credits in the form. Everyone else keeps existing credits, plus credits the
    // server wrote for photos imported from Wikimedia Commons.
    images: input.images.map(({ url, filename, credit, creditUrl, creditToken }) =>
      user.role === "admin" || (credit && verifyCredit(user.id, filename, credit, creditUrl ?? "", creditToken))
        ? { url, filename, ...(credit ? { credit } : {}), ...(creditUrl ? { creditUrl } : {}) }
        : { url, filename, ...credits.get(filename) },
    ),
  };

  let slug: string;
  if (existing) {
    const removed = existing.images.map((i) => i.filename).filter((f) => !input.images.some((img) => img.filename === f));
    existing.set(fields);
    if (!input.died) existing.set("died", undefined);
    for (const key of ["knownFor", "quote", "quoteSource", "sourceUrl", "wikidataId"] as const) {
      if (!input[key]) existing.set(key, undefined);
    }
    if (!input.awards.length) existing.set("awards", undefined);
    if (!existing.slug) existing.slug = await uniqueSlug(input.name, async (s) => Boolean(await Legend.exists({ slug: s })));
    await existing.save();
    await deleteStoredImages(removed);
    slug = existing.slug!;
  } else {
    slug = await uniqueSlug(input.name, async (s) => Boolean(await Legend.exists({ slug: s })));
    await Legend.create({ ...fields, slug, author: user.id });
  }

  revalidatePath("/", "layout");
  redirect(`/legends/${slug}?saved=1`);
}

export async function deleteLegend(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in first." };
  if (!isObjectId(id)) return { ok: false, error: "Legend not found." };
  await dbConnect();
  const legend = await Legend.findById(id);
  if (!legend) return { ok: false, error: "Legend not found." };
  if (!canModify(user, legend.author)) return { ok: false, error: "You can only delete legends you posted." };

  await Promise.all([
    Connection.deleteMany({ $or: [{ from: legend._id }, { to: legend._id }] }),
    Comment.deleteMany({ _id: { $in: legend.comments } }),
    Report.deleteMany({ comment: { $in: legend.comments } }),
    User.updateMany({ favorites: legend._id }, { $pull: { favorites: legend._id } }),
  ]);
  await legend.deleteOne();
  await deleteStoredImages(legend.images.map((img) => img.filename));

  revalidatePath("/", "layout");
  redirect("/legends?deleted=1");
}

export async function toggleFeatured(id: string): Promise<ActionResult<{ featured: boolean }>> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { ok: false, error: "Only admins can feature legends." };
  if (!isObjectId(id)) return { ok: false, error: "Legend not found." };
  await dbConnect();
  const legend = await Legend.findById(id);
  if (!legend) return { ok: false, error: "Legend not found." };
  legend.featured = !legend.featured;
  await legend.save();
  revalidatePath("/", "layout");
  return { ok: true, data: { featured: legend.featured } };
}
