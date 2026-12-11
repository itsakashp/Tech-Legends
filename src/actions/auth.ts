"use server";

import { redirect } from "next/navigation";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { endSession, getCurrentUser, startSession } from "@/lib/auth/session";
import { safeNext } from "@/lib/auth/guards";
import { dbConnect } from "@/lib/db";
import { adminUsernames } from "@/lib/env";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import type { ActionResult } from "@/lib/types";
import { fieldErrors, loginSchema, registerSchema } from "@/lib/validation";
import { User } from "@/models/User";

export type AuthState = ActionResult & { values?: Record<string, string> };

const GENERIC_LOGIN_ERROR = "That username/email and password don't match.";

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const raw = { identifier: String(formData.get("identifier") ?? ""), password: String(formData.get("password") ?? "") };
  const values = { identifier: raw.identifier };
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error), values };

  const ip = await clientIp();
  const id = parsed.data.identifier.toLowerCase();
  const allowed = (await rateLimit(`login:ip:${ip}`, 20, 15 * 60)) && (await rateLimit(`login:id:${id}`, 8, 15 * 60));
  if (!allowed) return { ok: false, error: "Too many sign-in attempts. Please wait a few minutes and try again.", values };

  await dbConnect();
  const isEmail = parsed.data.identifier.includes("@");
  const user = await User.findOne(isEmail ? { email: parsed.data.identifier } : { username: parsed.data.identifier })
    .collation({ locale: "en", strength: 2 })
    .select("+hash +salt +passwordHash username role sessionVersion");
  if (!user) return { ok: false, error: GENERIC_LOGIN_ERROR, values };

  const { ok, needsRehash } = await verifyPassword(parsed.data.password, user);
  if (!ok) return { ok: false, error: GENERIC_LOGIN_ERROR, values };

  if (needsRehash) user.passwordHash = await hashPassword(parsed.data.password);
  if (adminUsernames().has(user.username) && user.role !== "admin") user.role = "admin";
  if (user.isModified()) await user.save();

  await startSession(String(user._id), user.sessionVersion ?? 0);
  redirect(safeNext(formData.get("next")));
}

export async function register(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const raw = {
    username: String(formData.get("username") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
  const values = { username: raw.username, email: raw.email };
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error), values };

  if (!(await rateLimit(`register:ip:${await clientIp()}`, 5, 60 * 60))) {
    return { ok: false, error: "Too many accounts created from this network. Try again later.", values };
  }

  await dbConnect();
  const { username, email, password } = parsed.data;
  const [usernameTaken, emailTaken] = await Promise.all([
    User.exists({ username }).collation({ locale: "en", strength: 2 }),
    User.exists({ email }).collation({ locale: "en", strength: 2 }),
  ]);
  if (usernameTaken || emailTaken) {
    return {
      ok: false,
      error: "Please choose different details.",
      fieldErrors: {
        ...(usernameTaken ? { username: ["That username is taken"] } : {}),
        ...(emailTaken ? { email: ["An account already uses this email. Try signing in."] } : {}),
      },
      values,
    };
  }

  const user = await User.create({
    username,
    email,
    passwordHash: await hashPassword(password),
    role: adminUsernames().has(username) ? "admin" : "user",
  });
  await startSession(String(user._id));
  redirect(safeNext(formData.get("next"), "/legends?welcome=1"));
}

export async function logout(): Promise<void> {
  if (await getCurrentUser()) await endSession();
  redirect("/");
}
