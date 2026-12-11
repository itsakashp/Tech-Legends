/** Tokens and the email for "forgot password". The link carries a random token; only its hash is stored. */
import { createHash, randomBytes } from "node:crypto";
import { escapeXml } from "@/lib/feeds";

export const RESET_TTL_MINUTES = 60;

export const hashResetToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function newResetToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashResetToken(token) };
}

/** 32 random bytes in base64url are always 43 characters. */
export const looksLikeResetToken = (token: string) => /^[A-Za-z0-9_-]{43}$/.test(token);

export function resetEmail({ username, link, minutes = RESET_TTL_MINUTES }: { username: string; link: string; minutes?: number }) {
  const lines = [
    `Hi ${username},`,
    "",
    "Someone asked to reset the password for your Tech Legends account. To choose a new one, open this link:",
    "",
    link,
    "",
    `The link works once and expires in ${minutes} minutes.`,
    "If you didn't ask for this, you can ignore this email: your password stays the same.",
  ];
  const html = `<!doctype html><html><body style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#0d0e16;line-height:1.5">
<p>Hi ${escapeXml(username)},</p>
<p>Someone asked to reset the password for your Tech Legends account. To choose a new one, use this button:</p>
<p><a href="${escapeXml(link)}" style="display:inline-block;background:#945dd6;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">Choose a new password</a></p>
<p style="color:#545a6f;font-size:14px">Or paste this link into your browser:<br>${escapeXml(link)}</p>
<p style="color:#545a6f;font-size:14px">The link works once and expires in ${minutes} minutes. If you didn't ask for this, you can ignore this email: your password stays the same.</p>
</body></html>`;
  return { subject: "Reset your Tech Legends password", text: lines.join("\n"), html };
}
