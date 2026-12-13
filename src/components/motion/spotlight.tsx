"use client";

import { useEffect } from "react";

/** Moves the cursor glow on glass cards (see `a.glass` and `.spotlight` in globals.css). */
export function SpotlightTracker() {
  useEffect(() => {
    function onMove(e: PointerEvent) {
      if (e.pointerType !== "mouse" || !(e.target instanceof Element)) return;
      const el = e.target.closest<HTMLElement>("a.glass, .spotlight");
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--sx", `${e.clientX - r.left}px`);
      el.style.setProperty("--sy", `${e.clientY - r.top}px`);
    }
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, []);
  return null;
}
