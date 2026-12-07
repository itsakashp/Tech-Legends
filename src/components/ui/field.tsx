import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-2xl border border-line bg-surface/70 px-4 text-[15px] text-fg placeholder:text-muted/70 shadow-inner transition-[border-color,box-shadow] outline-none focus:border-violet focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--violet)_22%,transparent)] aria-[invalid=true]:border-danger";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "h-12", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-28 py-3 leading-relaxed", className)} {...props} />;
}

type FieldProps = {
  label: string;
  htmlFor: string;
  error?: string[] | string;
  hint?: ReactNode;
  counter?: { value: number; max: number };
  optional?: boolean;
  children: ReactNode;
  className?: string;
};

export function Field({ label, htmlFor, error, hint, counter, optional, children, className }: FieldProps) {
  const message = Array.isArray(error) ? error[0] : error;
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-sm font-medium text-fg">
          {label}
          {optional && <span className="ml-1.5 font-normal text-muted">(optional)</span>}
        </label>
        {counter && (
          <span
            className={cn(
              "font-mono text-xs tabular-nums",
              counter.value > counter.max ? "text-danger" : "text-muted",
            )}
          >
            {counter.value}/{counter.max}
          </span>
        )}
      </div>
      {children}
      {message ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-sm text-danger">
          {message}
        </p>
      ) : hint ? (
        <p className="text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  );
}
