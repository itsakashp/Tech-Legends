import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { Button } from "@/components/ui/button";
import { resetTokenIsValid } from "@/lib/password-reset-queries";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" };

export default async function ResetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!(await resetTokenIsValid(token))) {
    return (
      <AuthShell title="This link has expired" subtitle="Reset links work once and only for an hour. Ask for a new one and use it soon.">
        <Button asChild size="lg" className="w-full">
          <Link href="/forgot-password">Send a new link</Link>
        </Button>
      </AuthShell>
    );
  }
  return (
    <AuthShell title="Choose a new password" subtitle="Once it's saved you'll be signed in, and any other devices will be signed out.">
      <ResetPasswordForm token={token} />
    </AuthShell>
  );
}
