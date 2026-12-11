/** "Sign in with GitHub" (OAuth web flow): the parts that don't touch the network or the database. */
import { randomBytes } from "node:crypto";

export const GITHUB_STATE_COOKIE = "tl_github";

export type GithubMode = "signin" | "link";
export type GithubState = { state: string; next: string; mode: GithubMode };

export const newState = () => randomBytes(16).toString("base64url");

export const encodeState = (s: GithubState) => Buffer.from(JSON.stringify(s)).toString("base64url");

export function decodeState(value: string | undefined): GithubState | null {
  if (!value) return null;
  try {
    const s = JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as Partial<GithubState>;
    if (typeof s.state !== "string" || typeof s.next !== "string" || (s.mode !== "signin" && s.mode !== "link")) return null;
    return { state: s.state, next: s.next, mode: s.mode };
  } catch {
    return null;
  }
}

export function authorizeUrl({ clientId, redirectUri, state }: { clientId: string; redirectUri: string; state: string }) {
  const params = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, scope: "read:user user:email", state, allow_signup: "true" });
  return `https://github.com/login/oauth/authorize?${params}`;
}

export type GithubEmail = { email: string; primary: boolean; verified: boolean };

/** The primary verified address, or any verified one. Unverified addresses are never used. */
export function pickEmail(emails: GithubEmail[]): string | null {
  const verified = emails.filter((e) => e.verified);
  return (verified.find((e) => e.primary) ?? verified[0])?.email.trim().toLowerCase() ?? null;
}

/** A username from a GitHub login that fits ours: 3–24 letters, numbers, dots, dashes or underscores. */
export function baseUsername(login: string) {
  const clean = login.replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 24);
  return clean.length >= 3 ? clean : `${clean}-gh`.replace(/^-/, "gh-");
}

/** `base`, then `base-2`, `base-3`… trimmed to fit, until `isTaken` says no. */
export async function uniqueUsername(login: string, isTaken: (name: string) => Promise<boolean>) {
  const base = baseUsername(login);
  for (let i = 1; i <= 50; i++) {
    const suffix = i === 1 ? "" : `-${i}`;
    const name = `${base.slice(0, 24 - suffix.length)}${suffix}`;
    if (!(await isTaken(name))) return name;
  }
  return `${base.slice(0, 15)}-${randomBytes(4).toString("hex")}`;
}

export type GithubDecision =
  | { action: "link"; userId: string }
  | { action: "signin"; userId: string }
  | { action: "create"; username: string; email: string }
  | { action: "taken" | "no-email" | "email-taken" };

/**
 * What the callback should do with a GitHub account. GitHub is never attached to an existing
 * account by email: whoever registered that email here may not own the GitHub account. They can
 * connect it from Settings after signing in with their password.
 */
export async function decideGithubAccount(
  profile: { id: number; login: string; email: string | null },
  ctx: { mode: GithubMode; currentUserId: string | null },
  lookup: {
    ownerOf: (githubId: number) => Promise<string | null>;
    emailTaken: (email: string) => Promise<boolean>;
    usernameTaken: (name: string) => Promise<boolean>;
  },
): Promise<GithubDecision> {
  const owner = await lookup.ownerOf(profile.id);
  if (ctx.currentUserId && ctx.mode === "link") {
    return owner && owner !== ctx.currentUserId ? { action: "taken" } : { action: "link", userId: ctx.currentUserId };
  }
  if (owner) return { action: "signin", userId: owner };
  if (!profile.email) return { action: "no-email" };
  if (await lookup.emailTaken(profile.email)) return { action: "email-taken" };
  return { action: "create", username: await uniqueUsername(profile.login, lookup.usernameTaken), email: profile.email };
}

/** Outcomes the callback reports back to the sign-in or settings page. */
export const GITHUB_NOTICES = {
  cancelled: "GitHub sign-in was cancelled.",
  failed: "GitHub sign-in didn't work. Please try again.",
  "no-email": "Your GitHub account has no verified email address, which we need to create an account.",
  "email-taken":
    "An account here already uses the email on your GitHub. Sign in with your password, then connect GitHub in Settings.",
  linked: "GitHub is connected. You can now sign in with it.",
  taken: "That GitHub account is already connected to another member.",
  unlinked: "GitHub is disconnected.",
} as const;

export type GithubNotice = keyof typeof GITHUB_NOTICES;

export const githubNotice = (code: string | undefined) =>
  code && code in GITHUB_NOTICES ? { code: code as GithubNotice, text: GITHUB_NOTICES[code as GithubNotice] } : null;

/** Adds `welcome=1` to a local path, keeping its own query string. */
export function withWelcome(next: string) {
  const url = new URL(next, "http://x");
  url.searchParams.set("welcome", "1");
  return `${url.pathname}${url.search}`;
}
