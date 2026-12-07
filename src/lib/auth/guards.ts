import "server-only";
import { redirect } from "next/navigation";
import type { Types } from "mongoose";
import { getCurrentUser, type CurrentUser } from "./session";

/** For pages: sends visitors to /login and brings them back afterwards. */
export async function requireUserOrRedirect(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}

export function canModify(user: CurrentUser | null, authorId: Types.ObjectId | string | null | undefined) {
  if (!user) return false;
  if (user.role === "admin") return true;
  return authorId != null && String(authorId) === user.id;
}

/** Only allow same-site relative paths as post-login destinations. */
export function safeNext(next: unknown, fallback = "/legends"): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  return next;
}
