import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/auth-forms";
import { GithubSignIn } from "@/components/auth/github-sign-in";
import { safeNext } from "@/lib/auth/guards";
import { getCurrentUser } from "@/lib/auth/session";
import { githubConfigured } from "@/lib/github";
import { githubNotice } from "@/lib/github-auth";

export const metadata: Metadata = { title: "Join" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string; github?: string }> }) {
  const params = await searchParams;
  const next = safeNext(params.next, "/legends");
  if (await getCurrentUser()) redirect(next);
  return (
    <AuthShell
      title="Join the community"
      subtitle={
        <>
          Celebrate the people who built computing. <span className="text-fg">It takes 20 seconds.</span>
        </>
      }
    >
      {githubConfigured() && <GithubSignIn next={next} notice={githubNotice(params.github)} />}
      <RegisterForm next={next} />
    </AuthShell>
  );
}
