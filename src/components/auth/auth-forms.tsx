"use client";

import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { login, register, type AuthState } from "@/actions/auth";
import { requestPasswordReset, resetPassword, type ForgotState } from "@/actions/password-reset";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { PasswordInput, StrengthMeter } from "./password-input";

const initial: AuthState = { ok: true };

function FormError({ state }: { state: AuthState }) {
  if (state.ok) return null;
  return (
    <p role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
      {state.error}
    </p>
  );
}

export function LoginForm({ next, canReset }: { next: string; canReset?: boolean }) {
  const [state, action, pending] = useActionState(login, initial);
  const errors = state.ok ? undefined : state.fieldErrors;
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormError state={state} />
      <Field label="Username or email" htmlFor="identifier" error={errors?.identifier}>
        <Input
          id="identifier"
          name="identifier"
          autoComplete="username"
          autoCapitalize="none"
          defaultValue={state.values?.identifier}
          aria-invalid={Boolean(errors?.identifier)}
          required
        />
      </Field>
      <Field label="Password" htmlFor="password" error={errors?.password}>
        <PasswordInput id="password" name="password" autoComplete="current-password" aria-invalid={Boolean(errors?.password)} required />
      </Field>
      {canReset && (
        <p className="-mt-2 text-right text-sm">
          <Link href="/forgot-password" className="text-muted underline-offset-4 hover:text-fg hover:underline">
            Forgot your password?
          </Link>
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <LoaderCircle className="animate-spin" />} Sign in
      </Button>
      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-medium text-fg underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(register, initial);
  const [password, setPassword] = useState("");
  const errors = state.ok ? undefined : state.fieldErrors;
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormError state={state} />
      <Field label="Username" htmlFor="username" error={errors?.username} hint="Shown on your legends and comments.">
        <Input
          id="username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          defaultValue={state.values?.username}
          aria-invalid={Boolean(errors?.username)}
          required
          minLength={3}
          maxLength={24}
        />
      </Field>
      <Field label="Email" htmlFor="email" error={errors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.values?.email}
          aria-invalid={Boolean(errors?.email)}
          required
        />
      </Field>
      <Field label="Password" htmlFor="password" error={errors?.password}>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={Boolean(errors?.password)}
          required
          minLength={8}
        />
      </Field>
      <StrengthMeter password={password} />
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <LoaderCircle className="animate-spin" />} Create account
      </Button>
      <p className="text-center text-sm text-muted">
        Already a member?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-medium text-fg underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

const forgotInitial: ForgotState = { ok: true };

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, forgotInitial);
  const errors = state.ok ? undefined : state.fieldErrors;
  if (state.ok && state.message) {
    return (
      <div className="space-y-5">
        <p role="status" className="rounded-2xl border border-lime/40 bg-lime/10 px-4 py-3 text-sm">
          {state.message} Check your spam folder if it hasn&apos;t arrived in a few minutes.
        </p>
        <p className="text-center text-sm text-muted">
          <Link href="/login" className="font-medium text-fg underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormError state={state} />
      <Field label="Username or email" htmlFor="identifier" error={errors?.identifier}>
        <Input
          id="identifier"
          name="identifier"
          autoComplete="username"
          autoCapitalize="none"
          defaultValue={state.values?.identifier}
          aria-invalid={Boolean(errors?.identifier)}
          required
        />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <LoaderCircle className="animate-spin" />} Email me a link
      </Button>
      <p className="text-center text-sm text-muted">
        Remembered it?{" "}
        <Link href="/login" className="font-medium text-fg underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword.bind(null, token), initial);
  const [password, setPassword] = useState("");
  const errors = state.ok ? undefined : state.fieldErrors;
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormError state={state} />
      <Field label="New password" htmlFor="password" error={errors?.password}>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={Boolean(errors?.password)}
          required
          minLength={8}
        />
      </Field>
      <StrengthMeter password={password} />
      <Field label="Type it again" htmlFor="confirm" error={errors?.confirm}>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" aria-invalid={Boolean(errors?.confirm)} required />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <LoaderCircle className="animate-spin" />} Save and sign in
      </Button>
    </form>
  );
}
