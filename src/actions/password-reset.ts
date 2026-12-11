"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { hashPassword } from "@/lib/auth/password";
import { startSession } from "@/lib/auth/session";
import { dbConnect } from "@/lib/db";
import { siteUrl } from "@/lib/env";
import { canSendMail, sendMail } from "@/lib/mail";
import { hashResetToken, looksLikeResetToken, newResetToken, RESET_TTL_MINUTES, resetEmail } from "@/lib/password-reset";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import type { ActionResult } from "@/lib/types";
import { fieldErrors, forgotPasswordSchema, resetPasswordSchema } from "@/lib/validation";
import { PasswordReset } from "@/models/PasswordReset";
import { User } from "@/models/User";

export type ForgotState = ActionResult & { values?: { identifier: string } };

const LINK_EXPIRED = "This reset link has expired or was already used. Ask for a new one.";

/** Always answers the same way, so it can't be used to find out who has an account. */
export async function requestPasswordReset(_prev: ForgotState, formData: FormData): Promise<ForgotState> {
  const values = { identifier: String(formData.get("identifier") ?? "") };
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) return { ok: false, error: "Check the highlighted field.", fieldErrors: fieldErrors(parsed.error), values };
  if (!canSendMail()) return { ok: false, error: "Password reset by email isn't available on this site yet.", values };

  const id = parsed.data.identifier.toLowerCase();
  const allowed = (await rateLimit(`reset:ip:${await clientIp()}`, 10, 60 * 60)) && (await rateLimit(`reset:id:${id}`, 3, 60 * 60));
  if (!allowed) return { ok: false, error: "Too many reset requests. Please wait an hour and try again.", values };

  await dbConnect();
  const isEmail = parsed.data.identifier.includes("@");
  const user = await User.findOne(isEmail ? { email: parsed.data.identifier } : { username: parsed.data.identifier })
    .collation({ locale: "en", strength: 2 })
    .select("username email")
    .lean();
  if (user?.email) {
    const { token, hash } = newResetToken();
    await PasswordReset.deleteMany({ user: user._id });
    await PasswordReset.create({ user: user._id, tokenHash: hash, expiresAt: new Date(Date.now() + RESET_TTL_MINUTES * 60_000) });
    const message = resetEmail({ username: user.username, link: `${siteUrl()}/reset-password/${token}` });
    // Send after responding, so the answer takes as long whether or not the account exists.
    after(() => sendMail({ to: user.email, ...message }));
  }
  return { ok: true, message: `If an account matches, we've emailed a link to reset its password. It works for ${RESET_TTL_MINUTES} minutes.` };
}

export async function resetPassword(token: string, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse({
    password: String(formData.get("password") ?? ""),
    confirm: String(formData.get("confirm") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  if (!(await rateLimit(`reset:submit:${await clientIp()}`, 10, 15 * 60))) {
    return { ok: false, error: "Too many attempts. Please wait a few minutes and try again." };
  }
  if (!looksLikeResetToken(token)) return { ok: false, error: LINK_EXPIRED };

  await dbConnect();
  const reset = await PasswordReset.findOneAndDelete({ tokenHash: hashResetToken(token), expiresAt: { $gt: new Date() } }).lean();
  const user = reset && (await User.findById(reset.user).select("+hash +salt +passwordHash sessionVersion"));
  if (!user) return { ok: false, error: LINK_EXPIRED };

  user.passwordHash = await hashPassword(parsed.data.password);
  user.set("hash", undefined);
  user.set("salt", undefined);
  user.sessionVersion = (user.sessionVersion ?? 0) + 1;
  await user.save();
  await PasswordReset.deleteMany({ user: user._id });
  await startSession(String(user._id), user.sessionVersion);
  redirect("/?reset=1");
}
