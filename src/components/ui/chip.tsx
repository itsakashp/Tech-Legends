import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function Chip({ active, className, ...props }: ComponentProps<"button"> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors",
        active
          ? "border-transparent bg-fg text-bg"
          : "border-line bg-glass text-muted hover:border-violet/60 hover:text-fg",
        className,
      )}
      {...props}
    />
  );
}

export function Tag({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-line bg-glass px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-muted",
        className,
      )}
      {...props}
    />
  );
}
