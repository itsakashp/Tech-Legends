"use client";

import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { localMonthDay, monthDaySlug } from "@/lib/birthdays";

const subscribe = () => () => {};

export function BornTodayRedirect() {
  const router = useRouter();
  // Empty on the server; the visitor's local date once running in the browser.
  const href = useSyncExternalStore(
    subscribe,
    () => `/born/${monthDaySlug(localMonthDay())}`,
    () => "",
  );
  useEffect(() => {
    if (href) router.replace(href);
  }, [href, router]);
  return (
    <section className="flex min-h-[60svh] flex-col items-center justify-center gap-3 px-5 pt-24 text-muted">
      <LoaderCircle className="size-6 animate-spin" />
      <p>Finding today&apos;s birthdays…</p>
      {href && (
        <Link href={href} className="text-fg underline-offset-4 hover:underline">
          Open today&apos;s page
        </Link>
      )}
    </section>
  );
}
