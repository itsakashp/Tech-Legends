import type { Metadata } from "next";
import Link from "next/link";
import { disconnectGithub } from "@/actions/profile";
import { ProfileForm, PasswordForm } from "@/components/profile/settings-forms";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { GitHubIcon } from "@/components/ui/github-icon";
import { requireUserOrRedirect } from "@/lib/auth/guards";
import { dbConnect } from "@/lib/db";
import { githubConfigured } from "@/lib/github";
import { githubNotice } from "@/lib/github-auth";
import { User } from "@/models/User";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ github?: string }> }) {
  const user = await requireUserOrRedirect("/settings");
  await dbConnect();
  const doc = await User.findById(user.id).select("bio email githubLogin +passwordHash +hash").lean();
  const hasPassword = Boolean(doc?.passwordHash || doc?.hash);
  const notice = githubNotice((await searchParams).github);

  return (
    <section className="mx-auto max-w-3xl px-5 pb-10 pt-28 sm:px-8">
      <div className="flex items-center gap-4">
        <Avatar name={user.username} size={64} />
        <div>
          <h1 className="font-display text-3xl font-bold">Settings</h1>
          <p className="text-muted">
            Signed in as{" "}
            <Link href={`/u/${user.username}`} className="text-fg underline-offset-4 hover:underline">
              @{user.username}
            </Link>
            {doc?.email && <span className="hidden sm:inline"> · {doc.email}</span>}
          </p>
        </div>
      </div>

      <div className="mt-10 space-y-6">
        <div className="glass rounded-[28px] p-6 sm:p-8">
          <h2 className="font-display text-xl font-semibold">Profile</h2>
          <div className="mt-6">
            <ProfileForm bio={doc?.bio ?? ""} />
          </div>
        </div>
        <div className="glass rounded-[28px] p-6 sm:p-8">
          <h2 className="font-display text-xl font-semibold">{hasPassword ? "Password" : "Set a password"}</h2>
          {!hasPassword && <p className="mt-2 text-sm text-muted">You signed up with GitHub. Add a password to sign in without it.</p>}
          <div className="mt-6">
            <PasswordForm hasPassword={hasPassword} />
          </div>
        </div>
        {(githubConfigured() || doc?.githubLogin) && (
          <div className="glass rounded-[28px] p-6 sm:p-8">
            <h2 className="font-display text-xl font-semibold">Connected accounts</h2>
            {notice && (
              <p role="status" className="mt-4 rounded-2xl border border-line bg-surface-2/60 px-4 py-3 text-sm">
                {notice.text}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <p className="flex items-center gap-3">
                <GitHubIcon className="size-6" />
                <span>
                  <span className="block font-medium">GitHub</span>
                  <span className="block text-sm text-muted">{doc?.githubLogin ? `Connected as @${doc.githubLogin}` : "Not connected"}</span>
                </span>
              </p>
              {doc?.githubLogin ? (
                hasPassword ? (
                  <form action={disconnectGithub}>
                    <Button type="submit" variant="ghost">
                      Disconnect
                    </Button>
                  </form>
                ) : (
                  <p className="max-w-56 text-sm text-muted">Set a password before disconnecting, so you can still sign in.</p>
                )
              ) : (
                <Button asChild variant="secondary">
                  <a href="/auth/github?mode=link">Connect GitHub</a>
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
