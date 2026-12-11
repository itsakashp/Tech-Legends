import "server-only";
import { env } from "@/lib/env";
import { pickEmail, type GithubEmail } from "@/lib/github-auth";

export function githubConfigured() {
  const e = env();
  return Boolean(e.GITHUB_CLIENT_ID && e.GITHUB_CLIENT_SECRET);
}

export type GithubProfile = { id: number; login: string; email: string | null };

async function json<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  return (await res.json()) as T;
}

/** Trades the callback's code for an access token, then reads the account and its verified email. */
export async function githubProfile(code: string, redirectUri: string): Promise<GithubProfile> {
  const e = env();
  const token = await json<{ access_token?: string }>("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({ client_id: e.GITHUB_CLIENT_ID, client_secret: e.GITHUB_CLIENT_SECRET, code, redirect_uri: redirectUri }),
  });
  if (!token.access_token) throw new Error("GitHub gave no access token");
  const headers = { accept: "application/vnd.github+json", authorization: `Bearer ${token.access_token}`, "user-agent": "tech-legends" };
  const [user, emails] = await Promise.all([
    json<{ id: number; login: string }>("https://api.github.com/user", { headers }),
    json<GithubEmail[]>("https://api.github.com/user/emails", { headers }),
  ]);
  return { id: user.id, login: user.login, email: pickEmail(emails) };
}
