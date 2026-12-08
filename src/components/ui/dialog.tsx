"use client";

import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

export function DialogContent({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm" />
      <D.Content
        data-lenis-prevent
        className={cn(
          "glass fixed left-1/2 top-1/2 z-[81] max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-3xl !bg-glass-strong p-6 shadow-2xl outline-none",
          className,
        )}
      >
        <D.Title className="font-display text-xl font-semibold">{title}</D.Title>
        {description && <D.Description className="mt-2 text-sm text-muted">{description}</D.Description>}
        <div className="mt-5">{children}</div>
        <D.Close
          aria-label="Close"
          className="absolute right-4 top-4 grid size-9 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-fg"
        >
          <X className="size-4" />
        </D.Close>
      </D.Content>
    </D.Portal>
  );
}
