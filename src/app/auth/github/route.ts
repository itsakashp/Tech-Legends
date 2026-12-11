import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/guards";
import { env, siteUrl } from "@/lib/env";
import { githubConfigured } from "@/lib/github";
import { authorizeUrl, encodeState, GITHUB_STATE_COOKIE, newState } from "@/lib/github-auth";

/** Starts "Sign in with GitHub" (or connecting GitHub from Settings with ?mode=link). */
export async function GET(req: NextRequest) {
  if (!githubConfigured()) return NextResponse.redirect(`${siteUrl()}/login`);
  const mode = req.nextUrl.searchParams.get("mode") === "link" ? "link" : "signin";
  const next = safeNext(req.nextUrl.searchParams.get("next"), mode === "link" ? "/settings" : "/legends");
  const state = newState();
  (await cookies()).set(GITHUB_STATE_COOKIE, encodeState({ state, next, mode }), {
    httpOnly: true,
    secure: env().NODE_ENV === "production",
    sameSite: "lax",
    path: "/auth/github",
    maxAge: 10 * 60,
  });
  return NextResponse.redirect(authorizeUrl({ clientId: env().GITHUB_CLIENT_ID!, redirectUri: `${siteUrl()}/auth/github/callback`, state }));
}
