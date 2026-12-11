"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

const MESSAGES: Record<string, string> = {
  saved: "Legend saved. Thanks for contributing!",
  deleted: "Legend deleted.",
  welcome: "Welcome to Tech Legends! You're signed in.",
  reset: "Your password has been changed and you're signed in.",
};

/** Turns one-shot query flags (?saved=1) into toasts, then removes them from the URL. */
export function FlashToaster() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const hits = Object.keys(MESSAGES).filter((key) => params.has(key));
    if (hits.length === 0) return;
    hits.forEach((key) => toast.success(MESSAGES[key]));
    const next = new URLSearchParams(params);
    hits.forEach((key) => next.delete(key));
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [params, pathname, router]);

  return null;
}
