import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/auth-forms";
import { safeNext } from "@/lib/auth/guards";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Join" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next, "/legends");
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
      <RegisterForm next={next} />
    </AuthShell>
  );
}
