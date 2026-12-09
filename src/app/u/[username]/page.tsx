import { ArrowUpRight, Settings } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CountUp, Reveal } from "@/components/motion/primitives";
import { BadgeGrid } from "@/components/profile/badges";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { getContributions } from "@/lib/contributor-queries";
import { getProfile } from "@/lib/queries";

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  return { title: `@${decodeURIComponent(username)}` };
}

export default async function ProfilePage({ params }: Props) {
  const username = decodeURIComponent((await params).username);
  const [profile, viewer] = await Promise.all([getProfile(username), getCurrentUser()]);
  if (!profile) notFound();
  const contributions = await getContributions(profile.id);
  const earned = contributions.badges.filter((b) => b.earned).length;
  const isSelf = viewer?.username === profile.username;
  const joined = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(new Date(profile.joined));

  return (
    <section className="mx-auto max-w-7xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <Reveal>
        <div className="glass relative overflow-hidden rounded-[36px] p-6 sm:p-10">
          <div aria-hidden className="absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_top_left,var(--glow),transparent_70%)]" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
            <Avatar name={profile.username} size={96} className="ring-4 ring-bg" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="truncate font-display text-3xl font-bold sm:text-4xl">@{profile.username}</h1>
                {profile.role === "admin" && (
                  <span className="rounded-full border border-lime/40 px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-lime">
                    Admin
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-muted">Member since {joined}</p>
              {profile.bio && <p className="mt-3 max-w-2xl text-fg/85">{profile.bio}</p>}
            </div>
            {isSelf && (
              <Button asChild variant="secondary" size="sm" className="self-start sm:self-center">
                <Link href="/settings">
                  <Settings /> Edit profile
                </Link>
              </Button>
            )}
          </div>
          <dl className="relative mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Legends added", value: profile.legends.length },
              { label: "Edits that went live", value: contributions.stats.edits },
              { label: "Comments", value: profile.commentCount },
              { label: contributions.rank ? `Points · #${contributions.rank} of ${contributions.of}` : "Points", value: contributions.score },
            ].map((s) => (
              <div key={s.label} className="rounded-3xl bg-surface-2/60 p-4 sm:p-5">
                <dd className="font-display text-3xl font-bold text-gradient">
                  <CountUp value={s.value} />
                </dd>
                <dt className="mt-1 text-xs text-muted sm:text-sm">{s.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </Reveal>

      <section className="mt-10" aria-labelledby="badges-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 id="badges-heading" className="font-display text-2xl font-semibold">
            Badges <span className="font-mono text-base text-muted">{earned}/{contributions.badges.length}</span>
          </h2>
          <Link href="/contributors" className="inline-flex items-center gap-1 text-sm text-muted transition hover:text-fg">
            Leaderboard <ArrowUpRight className="size-4" />
          </Link>
        </div>
        <BadgeGrid badges={contributions.badges} />
      </section>

      <div className="mt-10">
        <ProfileTabs legends={profile.legends} favorites={profile.favorites} isSelf={isSelf} />
      </div>
    </section>
  );
}
