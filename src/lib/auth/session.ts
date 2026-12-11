import "server-only";
import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { cache } from "react";
import { env } from "@/lib/env";
import { dbConnect, isObjectId } from "@/lib/db";
import { User } from "@/models/User";

/** `v` must match the user's `sessionVersion`; older sessions are treated as signed out. */
export type SessionData = { userId: string; v?: number };

export type CurrentUser = {
  id: string;
  username: string;
  role: "user" | "admin";
};

function sessionOptions(): SessionOptions {
  const e = env();
  return {
    cookieName: "tl_session",
    password: e.SESSION_PASSWORD,
    ttl: 60 * 60 * 24 * 7,
    cookieOptions: {
      httpOnly: true,
      secure: e.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    },
  };
}

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions());
}

/** The signed-in user, loaded once per request. Returns null for visitors or deleted accounts. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await getSession();
  const userId = session.userId;
  if (!userId || !isObjectId(userId)) return null;
  await dbConnect();
  const user = await User.findById(userId).select("username role sessionVersion").lean();
  if (!user || (user.sessionVersion ?? 0) !== (session.v ?? 0)) return null;
  return { id: String(user._id), username: user.username, role: user.role === "admin" ? "admin" : "user" };
});

export async function startSession(userId: string, version = 0) {
  const session = await getSession();
  session.userId = userId;
  session.v = version;
  await session.save();
}

export async function endSession() {
  const session = await getSession();
  session.destroy();
}
