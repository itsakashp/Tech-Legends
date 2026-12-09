"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { collectionSchema } from "@/lib/collections";
import { dbConnect, isObjectId } from "@/lib/db";
import type { ActionResult } from "@/lib/types";
import { fieldErrors } from "@/lib/validation";
import { Collection } from "@/models/Collection";
import { Legend } from "@/models/Legend";

export type CollectionFormState = ActionResult;

/** Creates or updates a collection (admins only). Items arrive as JSON: [{ slug, note }]. */
export async function saveCollection(_prev: CollectionFormState, formData: FormData): Promise<CollectionFormState> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { ok: false, error: "Only admins can manage collections." };

  let items: unknown = [];
  try {
    items = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    items = [];
  }
  const parsed = collectionSchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug"),
    description: formData.get("description") ?? "",
    items,
  });
  if (!parsed.success) return { ok: false, error: "Some fields need attention.", fieldErrors: fieldErrors(parsed.error) };
  const input = parsed.data;

  await dbConnect();
  const id = String(formData.get("id") ?? "");
  const existing = id ? (isObjectId(id) ? await Collection.findById(id) : null) : null;
  if (id && !existing) return { ok: false, error: "This collection no longer exists." };
  if (await Collection.exists({ slug: input.slug, ...(existing ? { _id: { $ne: existing._id } } : {}) })) {
    return { ok: false, error: "Another collection uses that address.", fieldErrors: { slug: ["Already taken"] } };
  }

  const legends = await Legend.find({ slug: { $in: input.items.map((i) => i.slug) } })
    .select("slug")
    .lean<{ _id: unknown; slug: string }[]>();
  const ids = new Map(legends.map((l) => [l.slug, l._id]));
  const missing = input.items.filter((i) => !ids.has(i.slug)).map((i) => i.slug);
  if (missing.length) return { ok: false, error: `Not found: ${missing.join(", ")}. Remove them and try again.` };

  const values = {
    slug: input.slug,
    title: input.title,
    description: input.description,
    items: input.items.map((i) => ({ legend: ids.get(i.slug), note: i.note })),
  };
  if (existing) {
    existing.set(values);
    await existing.save();
  } else {
    await Collection.create({ ...values, author: user.id });
  }
  revalidatePath("/", "layout");
  redirect(`/collections/${input.slug}`);
}

export async function deleteCollection(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { ok: false, error: "Only admins can manage collections." };
  if (!isObjectId(id)) return { ok: false, error: "Collection not found." };
  await dbConnect();
  await Collection.deleteOne({ _id: id });
  revalidatePath("/", "layout");
  return { ok: true, message: "Collection deleted." };
}
