"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { LegendFormState } from "@/actions/legends";
import { canModify } from "@/lib/auth/guards";
import { getCurrentUser } from "@/lib/auth/session";
import { dbConnect, isObjectId } from "@/lib/db";
import { readLegendForm } from "@/lib/legend-form-data";
import { rateLimit } from "@/lib/rate-limit";
import { applyTracked, trackedFromDoc } from "@/lib/revision-store";
import { changedKeys, pick, SUMMARY_CHARS, trackedFromInput, type Tracked } from "@/lib/revisions";
import type { ActionResult } from "@/lib/types";
import { fieldErrors, legendSchema } from "@/lib/validation";
import { Legend } from "@/models/Legend";
import { Revision } from "@/models/Revision";

/** Checks that a set of facts would still pass the legend form's validation. */
function validate(values: Tracked): string | null {
  const parsed = legendSchema.safeParse({ ...values, images: [], wikidataId: "" });
  return parsed.success ? null : parsed.error.issues[0]!.message;
}

async function nameTaken(name: string, exceptId: unknown) {
  return Boolean(
    await Legend.findOne({ name, _id: { $ne: exceptId } })
      .collation({ locale: "en", strength: 2 })
      .select("_id")
      .lean(),
  );
}

/** A signed-in reader proposes changes to a legend they can't edit directly. */
export async function suggestEdit(_prev: LegendFormState, formData: FormData): Promise<LegendFormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Your session expired. Sign in again to send your suggestion." };
  const id = String(formData.get("id") ?? "");
  if (!isObjectId(id)) return { ok: false, error: "This legend no longer exists." };

  const parsed = legendSchema.safeParse({ ...readLegendForm(formData), images: [] });
  const summary = String(formData.get("summary") ?? "").trim();
  const summaryError =
    summary.length < 5 ? "Say what you changed and why" : summary.length > SUMMARY_CHARS ? `Keep it under ${SUMMARY_CHARS} characters` : null;
  if (!parsed.success || summaryError) {
    return {
      ok: false,
      error: "Some fields need attention.",
      fieldErrors: { ...(parsed.success ? {} : fieldErrors(parsed.error)), ...(summaryError ? { summary: [summaryError] } : {}) },
    };
  }

  await dbConnect();
  const legend = await Legend.findById(id);
  if (!legend) return { ok: false, error: "This legend no longer exists." };
  if (canModify(user, legend.author)) return { ok: false, error: "You can edit this legend directly." };
  if (await Revision.exists({ legend: legend._id, author: user.id, status: "pending" })) {
    return { ok: false, error: "You already have a suggestion waiting for this legend. Withdraw it from the history page to send a new one." };
  }
  if (!(await rateLimit(`suggest:${user.id}`, 10, 60 * 60))) {
    return { ok: false, error: "You've sent a lot of suggestions. Please try again later." };
  }

  const before = trackedFromDoc(legend);
  const after = trackedFromInput(parsed.data);
  const keys = changedKeys(before, after);
  if (keys.length === 0) return { ok: false, error: "Nothing has changed yet. Edit a field, then send your suggestion." };
  if (keys.includes("name") && (await nameTaken(after.name, legend._id))) {
    return { ok: false, error: "A legend with this name already exists.", fieldErrors: { name: ["Already on Tech Legends"] } };
  }

  await Revision.create({
    legend: legend._id,
    author: user.id,
    kind: "suggestion",
    status: "pending",
    summary,
    before: pick(before, keys),
    after: pick(after, keys),
  });
  revalidatePath(`/legends/${legend.slug}`, "layout");
  redirect(`/legends/${legend.slug}/history?suggested=1`);
}

/** The legend's author or an admin applies or rejects a pending suggestion. */
export async function reviewSuggestion(revisionId: string, decision: "approve" | "reject"): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in first." };
  if (!isObjectId(revisionId)) return { ok: false, error: "Suggestion not found." };
  await dbConnect();
  const revision = await Revision.findById(revisionId);
  if (!revision || revision.kind !== "suggestion") return { ok: false, error: "Suggestion not found." };
  if (revision.status !== "pending") return { ok: false, error: "This suggestion has already been handled." };
  const legend = await Legend.findById(revision.legend);
  if (!legend) return { ok: false, error: "This legend no longer exists." };
  if (!canModify(user, legend.author)) return { ok: false, error: "Only the legend's author or an admin can review suggestions." };

  if (decision === "reject") {
    revision.set({ status: "rejected", reviewer: user.id, reviewedAt: new Date() });
    await revision.save();
    revalidatePath(`/legends/${legend.slug}`, "layout");
    return { ok: true, message: "Suggestion declined." };
  }

  const current = trackedFromDoc(legend);
  const proposed = revision.after as Partial<Tracked>;
  const keys = changedKeys(current, proposed);
  const problem = validate({ ...current, ...proposed });
  if (problem) return { ok: false, error: `Can't apply it as it is: ${problem}` };
  if (keys.includes("name") && (await nameTaken(proposed.name!, legend._id))) {
    return { ok: false, error: "Another legend already has the suggested name." };
  }

  applyTracked(legend, pick(proposed, keys));
  await legend.save();
  // Keep what the fields really were just before applying, so a revert restores them exactly.
  revision.set({
    status: "applied",
    before: pick(current, keys),
    after: pick(proposed, keys),
    reviewer: user.id,
    reviewedAt: new Date(),
  });
  revision.markModified("before");
  revision.markModified("after");
  await revision.save();
  revalidatePath("/", "layout");
  return { ok: true, message: keys.length ? "Suggestion applied." : "The legend already matched this suggestion." };
}

/** Restores the values a change replaced, recording the revert as a new revision. */
export async function revertRevision(revisionId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in first." };
  if (!isObjectId(revisionId)) return { ok: false, error: "Change not found." };
  await dbConnect();
  const revision = await Revision.findById(revisionId);
  if (!revision || revision.status !== "applied" || revision.kind === "create") return { ok: false, error: "That change can't be reverted." };
  const legend = await Legend.findById(revision.legend);
  if (!legend) return { ok: false, error: "This legend no longer exists." };
  if (!canModify(user, legend.author)) return { ok: false, error: "Only the legend's author or an admin can revert changes." };

  const current = trackedFromDoc(legend);
  const target = revision.before as Partial<Tracked>;
  const keys = changedKeys(current, target);
  if (keys.length === 0) return { ok: false, error: "Those facts already have their earlier values." };
  const problem = validate({ ...current, ...target });
  if (problem) return { ok: false, error: `Can't revert: ${problem}` };
  if (keys.includes("name") && (await nameTaken(target.name!, legend._id))) {
    return { ok: false, error: "Another legend now has the earlier name." };
  }

  applyTracked(legend, pick(target, keys));
  await legend.save();
  await Revision.create({
    legend: legend._id,
    author: user.id,
    kind: "revert",
    status: "applied",
    summary: revision.summary ? `Reverted “${revision.summary.slice(0, 120)}”` : "Reverted an earlier change",
    before: pick(current, keys),
    after: pick(target, keys),
    revertOf: revision._id,
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Change reverted." };
}

/** The person who suggested an edit can take it back while it's pending. */
export async function withdrawSuggestion(revisionId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in first." };
  if (!isObjectId(revisionId)) return { ok: false, error: "Suggestion not found." };
  await dbConnect();
  const result = await Revision.updateOne(
    { _id: revisionId, author: user.id, kind: "suggestion", status: "pending" },
    { $set: { status: "withdrawn" } },
  );
  if (result.modifiedCount === 0) return { ok: false, error: "There's no pending suggestion of yours to withdraw." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Suggestion withdrawn." };
}
