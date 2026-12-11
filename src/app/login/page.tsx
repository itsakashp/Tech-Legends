import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/auth-forms";
import { GithubSignIn } from "@/components/auth/github-sign-in";
import { safeNext } from "@/lib/auth/guards";
import { getCurrentUser } from "@/lib/auth/session";
import { githubConfigured } from "@/lib/github";
import { githubNotice } from "@/lib/github-auth";
import { canSendMail } from "@/lib/mail";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; github?: string }> }) {
  const params = await searchParams;
  const next = safeNext(params.next);
  if (await getCurrentUser()) redirect(next);
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to add legends, comment and save favourites.">
      {githubConfigured() && <GithubSignIn next={next} notice={githubNotice(params.github)} />}
      <LoginForm next={next} canReset={canSendMail()} />
    </AuthShell>
  );
}
