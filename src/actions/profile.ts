"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { getCurrentUser, startSession } from "@/lib/auth/session";
import { dbConnect } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import type { ActionResult } from "@/lib/types";
import { changePasswordSchema, fieldErrors, profileSchema } from "@/lib/validation";
import { User } from "@/models/User";

export async function updateProfile(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in first." };
  const parsed = profileSchema.safeParse({ bio: String(formData.get("bio") ?? "") });
  if (!parsed.success) return { ok: false, error: "Check your bio.", fieldErrors: fieldErrors(parsed.error) };
  await dbConnect();
  await User.updateOne({ _id: user.id }, { $set: { bio: parsed.data.bio } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Profile saved." };
}

export async function changePassword(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in first." };
  await dbConnect();
  const doc = await User.findById(user.id).select("+hash +salt +passwordHash sessionVersion");
  if (!doc) return { ok: false, error: "Account not found." };
  // Members who joined with GitHub may not have a password yet; they set one without a current password.
  const hasPassword = Boolean(doc.passwordHash || (doc.hash && doc.salt));
  const parsed = changePasswordSchema.safeParse({
    current: hasPassword ? String(formData.get("current") ?? "") : "(none)",
    next: String(formData.get("next") ?? ""),
    confirm: String(formData.get("confirm") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  if (!(await rateLimit(`password:${user.id}`, 5, 15 * 60))) return { ok: false, error: "Too many attempts. Try again later." };

  if (hasPassword) {
    const { ok } = await verifyPassword(parsed.data.current, doc);
    if (!ok) return { ok: false, error: "Current password is incorrect.", fieldErrors: { current: ["Incorrect password"] } };
  }

  doc.passwordHash = await hashPassword(parsed.data.next);
  doc.set("hash", undefined);
  doc.set("salt", undefined);
  doc.sessionVersion = (doc.sessionVersion ?? 0) + 1;
  await doc.save();
  await startSession(user.id, doc.sessionVersion);
  return { ok: true, message: "Password updated. Any other devices have been signed out." };
}

/** Removes the GitHub link, as long as the member can still sign in with a password. */
export async function disconnectGithub(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/settings");
  await dbConnect();
  const doc = await User.findById(user.id).select("+hash +passwordHash").lean();
  if (doc?.passwordHash || doc?.hash) await User.updateOne({ _id: user.id }, { $unset: { githubId: 1, githubLogin: 1 } });
  redirect("/settings?github=unlinked");
}
