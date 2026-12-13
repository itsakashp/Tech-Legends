"use client";

import { usePathname } from "next/navigation";
import { useEffect, ViewTransition, type ReactNode } from "react";

const PAGE = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "page" };

let navigated = false;

/** True once the app has hydrated, so later mounts come from client-side navigation. */
export const isClientNavigation = () => navigated;

/**
 * Animates the outgoing and incoming page on every navigation. Keyed by path, so changing only the
 * search params (filtering, sorting) updates in place without a page transition. Links can pass
 * `transitionTypes={["nav-forward"]}` or `["nav-back"]` to slide in that direction instead.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  useEffect(() => {
    navigated = true;
  }, []);
  return (
    <ViewTransition key={pathname} enter={PAGE} exit={PAGE} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
