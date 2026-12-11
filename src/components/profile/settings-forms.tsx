"use client";

import { LoaderCircle } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { changePassword, updateProfile } from "@/actions/profile";
import { PasswordInput, StrengthMeter } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/field";
import type { ActionResult } from "@/lib/types";

const initial: ActionResult = { ok: true };

function useResultToast(state: ActionResult) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (state.ok && state.message) toast.success(state.message);
    else if (!state.ok) toast.error(state.error);
  }, [state]);
}

export function ProfileForm({ bio }: { bio: string }) {
  const [state, action, pending] = useActionState(updateProfile, initial);
  const [value, setValue] = useState(bio);
  useResultToast(state);
  return (
    <form action={action} className="space-y-5">
      <Field
        label="Bio"
        htmlFor="bio"
        optional
        counter={{ value: value.length, max: 280 }}
        error={state.ok ? undefined : state.fieldErrors?.bio}
        hint="A line about you, shown on your profile."
      >
        <Textarea id="bio" name="bio" value={value} onChange={(e) => setValue(e.target.value)} rows={3} />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending && <LoaderCircle className="animate-spin" />} Save profile
      </Button>
    </form>
  );
}

export function PasswordForm({ hasPassword = true }: { hasPassword?: boolean }) {
  const [state, action, pending] = useActionState(changePassword, initial);
  const [next, setNext] = useState("");
  const errors = state.ok ? undefined : state.fieldErrors;
  useResultToast(state);
  return (
    <form action={action} className="space-y-5" noValidate>
      {hasPassword && (
        <Field label="Current password" htmlFor="current" error={errors?.current}>
          <PasswordInput id="current" name="current" autoComplete="current-password" aria-invalid={Boolean(errors?.current)} />
        </Field>
      )}
      <Field label="New password" htmlFor="next" error={errors?.next}>
        <PasswordInput
          id="next"
          name="next"
          autoComplete="new-password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          aria-invalid={Boolean(errors?.next)}
        />
      </Field>
      <StrengthMeter password={next} />
      <Field label="Confirm new password" htmlFor="confirm" error={errors?.confirm}>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" aria-invalid={Boolean(errors?.confirm)} />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending && <LoaderCircle className="animate-spin" />} {hasPassword ? "Update password" : "Set password"}
      </Button>
    </form>
  );
}
