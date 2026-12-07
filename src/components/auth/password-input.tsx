"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { Input } from "@/components/ui/field";
import { passwordScore } from "@/lib/auth/password-score";
import { cn } from "@/lib/cn";

export function PasswordInput({ className, ...props }: ComponentProps<"input">) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className={cn("pr-12", className)} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-fg"
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

const LABELS = ["Too short", "Weak", "Okay", "Strong", "Excellent"];
const COLORS = ["bg-danger", "bg-danger", "bg-amber-400", "bg-cyan", "bg-lime"];

export function StrengthMeter({ password }: { password: string }) {
  const score = password ? passwordScore(password) : -1;
  return (
    <div aria-live="polite" className="space-y-1.5">
      <div className="grid grid-cols-4 gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("h-1.5 rounded-full transition-colors duration-300", score > i ? COLORS[score] : "bg-surface-2")}
          />
        ))}
      </div>
      <p className="text-xs text-muted">{score < 0 ? "Use 8+ characters with a mix of letters, numbers and symbols." : LABELS[score]}</p>
    </div>
  );
}
