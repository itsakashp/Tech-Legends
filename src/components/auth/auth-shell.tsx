"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/layout/logo";

const ORBITS = [
  { size: 220, duration: 18, dots: 3 },
  { size: 320, duration: 28, dots: 4 },
  { size: 430, duration: 40, dots: 5 },
];

/** Split layout with an animated orbit graphic (hidden on small screens). */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <section className="mx-auto grid min-h-[100svh] max-w-6xl items-center gap-10 px-5 pb-28 pt-28 sm:px-8 lg:grid-cols-2 lg:pb-16">
      <div aria-hidden className="relative hidden aspect-square items-center justify-center lg:flex">
        {ORBITS.map((o, i) => (
          <motion.div
            key={o.size}
            className="absolute rounded-full border border-line"
            style={{ width: o.size, height: o.size }}
            animate={{ rotate: i % 2 ? -360 : 360 }}
            transition={{ repeat: Infinity, duration: o.duration, ease: "linear" }}
          >
            {Array.from({ length: o.dots }).map((_, d) => (
              <span
                key={d}
                className="absolute left-1/2 top-1/2 size-2.5 rounded-full"
                style={{
                  transform: `rotate(${(360 / o.dots) * d}deg) translateY(-${o.size / 2}px) translate(-50%, -50%)`,
                  background: ["#945dd6", "#13adc7", "#b8f97a"][(d + i) % 3],
                  boxShadow: "0 0 18px currentColor",
                }}
              />
            ))}
          </motion.div>
        ))}
        <div className="absolute size-40 rounded-full bg-[radial-gradient(circle,var(--glow),transparent_70%)]" />
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 120, damping: 14 }}
          className="glass grid size-28 place-items-center rounded-[32px]"
        >
          <LogoMark className="size-16" />
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="glass mx-auto w-full max-w-md rounded-[32px] p-6 sm:p-9"
      >
        <h1 className="font-display text-3xl font-bold sm:text-4xl">{title}</h1>
        <p className="mt-2 text-muted">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </motion.div>
    </section>
  );
}
