import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser, startSession } from "@/lib/auth/session";
import { dbConnect } from "@/lib/db";
import { siteUrl } from "@/lib/env";
import { githubConfigured, githubProfile, type GithubProfile } from "@/lib/github";
import { decideGithubAccount, decodeState, GITHUB_STATE_COOKIE, withWelcome, type GithubState } from "@/lib/github-auth";
import { User } from "@/models/User";

const go = (path: string) => NextResponse.redirect(`${siteUrl()}${path}`);

const sameState = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function GET(req: NextRequest) {
  const jar = await cookies();
  const saved = decodeState(jar.get(GITHUB_STATE_COOKIE)?.value);
  jar.delete({ name: GITHUB_STATE_COOKIE, path: "/auth/github" });
  const params = req.nextUrl.searchParams;
  const back = saved?.mode === "link" ? "/settings" : "/login";
  if (!githubConfigured() || !saved || !sameState(saved.state, params.get("state") ?? "")) return go(`${back}?github=failed`);
  if (params.get("error")) return go(`${back}?github=cancelled`);

  let profile: GithubProfile;
  try {
    profile = await githubProfile(params.get("code") ?? "", `${siteUrl()}/auth/github/callback`);
  } catch {
    return go(`${back}?github=failed`);
  }
  await dbConnect();
  return go(await finish(profile, saved));
}

async function finish(profile: GithubProfile, { mode, next }: GithubState): Promise<string> {
  const current = await getCurrentUser();
  const ci = { locale: "en", strength: 2 } as const;
  const decision = await decideGithubAccount(
    profile,
    { mode, currentUserId: current?.id ?? null },
    {
      ownerOf: async (githubId) => {
        const owner = await User.findOne({ githubId }).select("_id").lean();
        return owner ? String(owner._id) : null;
      },
      emailTaken: async (email) => Boolean(await User.exists({ email }).collation(ci)),
      usernameTaken: async (name) => Boolean(await User.exists({ username: name }).collation(ci)),
    },
  );

  switch (decision.action) {
    case "link":
      await User.updateOne({ _id: decision.userId }, { $set: { githubId: profile.id, githubLogin: profile.login } });
      return "/settings?github=linked";
    case "signin": {
      const user = await User.findByIdAndUpdate(decision.userId, { $set: { githubLogin: profile.login } }).select("sessionVersion").lean();
      await startSession(decision.userId, user?.sessionVersion ?? 0);
      return next;
    }
    case "create": {
      const user = await User.create({ username: decision.username, email: decision.email, githubId: profile.id, githubLogin: profile.login });
      await startSession(String(user._id), 0);
      return withWelcome(next);
    }
    case "taken":
      return "/settings?github=taken";
    default:
      return `/login?github=${decision.action}`;
  }
}
