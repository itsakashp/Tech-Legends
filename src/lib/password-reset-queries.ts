import "server-only";
import { dbConnect } from "@/lib/db";
import { hashResetToken, looksLikeResetToken } from "@/lib/password-reset";
import { PasswordReset } from "@/models/PasswordReset";

/** Whether a reset link can still be used (without using it up). */
export async function resetTokenIsValid(token: string) {
  if (!looksLikeResetToken(token)) return false;
  await dbConnect();
  return Boolean(await PasswordReset.exists({ tokenHash: hashResetToken(token), expiresAt: { $gt: new Date() } }));
}
