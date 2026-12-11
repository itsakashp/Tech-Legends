import { describe, expect, it } from "vitest";
import {
  authorizeUrl,
  baseUsername,
  decideGithubAccount,
  decodeState,
  encodeState,
  githubNotice,
  newState,
  pickEmail,
  uniqueUsername,
  withWelcome,
} from "@/lib/github-auth";

describe("GitHub sign-in helpers", () => {
  it("round-trips the state cookie and rejects tampered values", () => {
    const s = { state: newState(), next: "/legends/ada-lovelace", mode: "signin" as const };
    expect(decodeState(encodeState(s))).toEqual(s);
    expect(decodeState(undefined)).toBeNull();
    expect(decodeState("not-base64-json")).toBeNull();
    expect(decodeState(Buffer.from(JSON.stringify({ ...s, mode: "admin" })).toString("base64url"))).toBeNull();
    expect(newState()).not.toBe(newState());
  });

  it("builds the authorize URL", () => {
    const url = new URL(authorizeUrl({ clientId: "abc", redirectUri: "https://x.test/auth/github/callback", state: "s1" }));
    expect(url.origin + url.pathname).toBe("https://github.com/login/oauth/authorize");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: "abc",
      redirect_uri: "https://x.test/auth/github/callback",
      scope: "read:user user:email",
      state: "s1",
      allow_signup: "true",
    });
  });

  it("only uses verified email addresses, preferring the primary one", () => {
    expect(
      pickEmail([
        { email: "old@x.test", primary: false, verified: true },
        { email: "Main@X.test", primary: true, verified: true },
      ]),
    ).toBe("main@x.test");
    expect(pickEmail([{ email: "a@x.test", primary: true, verified: false }, { email: "b@x.test", primary: false, verified: true }])).toBe("b@x.test");
    expect(pickEmail([{ email: "a@x.test", primary: true, verified: false }])).toBeNull();
  });

  it("makes usernames that fit our rules and don't collide", async () => {
    expect(baseUsername("torvalds")).toBe("torvalds");
    expect(baseUsername("a-very-long-github-login-name-indeed")).toHaveLength(24);
    expect(baseUsername("ab")).toBe("ab-gh");
    const taken = new Set(["torvalds", "torvalds-2"]);
    expect(await uniqueUsername("torvalds", async (n) => taken.has(n))).toBe("torvalds-3");
    const long = "x".repeat(30);
    const name = await uniqueUsername(long, async (n) => n === "x".repeat(24));
    expect(name).toBe(`${"x".repeat(22)}-2`);
  });

  it("maps notices and keeps query strings when welcoming", () => {
    expect(githubNotice("taken")?.text).toMatch(/already connected/);
    expect(githubNotice("nope")).toBeNull();
    expect(githubNotice(undefined)).toBeNull();
    expect(withWelcome("/legends")).toBe("/legends?welcome=1");
    expect(withWelcome("/legends?sort=name")).toBe("/legends?sort=name&welcome=1");
  });
});

describe("decideGithubAccount", () => {
  const profile = { id: 42, login: "octocat", email: "octo@x.test" };
  const lookup = (o: { owner?: string; emails?: string[]; names?: string[] } = {}) => ({
    ownerOf: async (id: number) => (id === 42 ? (o.owner ?? null) : null),
    emailTaken: async (email: string) => (o.emails ?? []).includes(email),
    usernameTaken: async (name: string) => (o.names ?? []).includes(name),
  });

  it("signs in the member who connected this GitHub account", async () => {
    expect(await decideGithubAccount(profile, { mode: "signin", currentUserId: null }, lookup({ owner: "u1" }))).toEqual({ action: "signin", userId: "u1" });
  });

  it("creates a new member with a free username", async () => {
    expect(await decideGithubAccount(profile, { mode: "signin", currentUserId: null }, lookup({ names: ["octocat"] }))).toEqual({
      action: "create",
      username: "octocat-2",
      email: "octo@x.test",
    });
  });

  it("never attaches GitHub to an existing account by email", async () => {
    expect(await decideGithubAccount(profile, { mode: "signin", currentUserId: null }, lookup({ emails: ["octo@x.test"] }))).toEqual({ action: "email-taken" });
    expect(await decideGithubAccount({ ...profile, email: null }, { mode: "signin", currentUserId: null }, lookup())).toEqual({ action: "no-email" });
  });

  it("links from Settings unless another member already has it", async () => {
    expect(await decideGithubAccount(profile, { mode: "link", currentUserId: "me" }, lookup())).toEqual({ action: "link", userId: "me" });
    expect(await decideGithubAccount(profile, { mode: "link", currentUserId: "me" }, lookup({ owner: "me" }))).toEqual({ action: "link", userId: "me" });
    expect(await decideGithubAccount(profile, { mode: "link", currentUserId: "me" }, lookup({ owner: "other" }))).toEqual({ action: "taken" });
  });
});
