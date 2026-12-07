import type { Metadata } from "next";
import Link from "next/link";
import { ProfileForm, PasswordForm } from "@/components/profile/settings-forms";
import { Avatar } from "@/components/ui/avatar";
import { requireUserOrRedirect } from "@/lib/auth/guards";
import { dbConnect } from "@/lib/db";
import { User } from "@/models/User";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default async function SettingsPage() {
  const user = await requireUserOrRedirect("/settings");
  await dbConnect();
  const doc = await User.findById(user.id).select("bio email").lean();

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
          <h2 className="font-display text-xl font-semibold">Password</h2>
          <div className="mt-6">
            <PasswordForm />
          </div>
        </div>
      </div>
    </section>
  );
}
