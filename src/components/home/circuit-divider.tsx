"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/cn";

const PATHS = [
  "M0 30 H180 L210 10 H420 L450 30 H640 L670 50 H900 L930 30 H1200",
  "M0 50 H120 L150 30 H360 L390 50 H560 L590 10 H820 L850 30 H1200",
];
const NODES = [
  [180, 30],
  [420, 10],
  [640, 30],
  [900, 50],
  [360, 30],
  [590, 10],
  [850, 30],
];

/** Circuit traces that draw themselves when scrolled into view. */
export function CircuitDivider({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 60" className={cn("h-auto w-full", className)} aria-hidden>
      <defs>
        <linearGradient id="trace" x1="0" x2="1">
          <stop offset="0" stopColor="#945dd6" stopOpacity="0" />
          <stop offset=".3" stopColor="#945dd6" />
          <stop offset=".7" stopColor="#13adc7" />
          <stop offset="1" stopColor="#13adc7" stopOpacity="0" />
        </linearGradient>
      </defs>
      {PATHS.map((d, i) => (
        <motion.path
          key={d}
          d={d}
          fill="none"
          stroke="url(#trace)"
          strokeWidth={1.4}
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 2.2, delay: i * 0.3, ease: "easeInOut" }}
        />
      ))}
      {NODES.map(([cx, cy], i) => (
        <motion.circle
          key={i}
          cx={cx}
          cy={cy}
          r={3}
          fill="#b8f97a"
          initial={{ scale: 0 }}
          whileInView={{ scale: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.8 + i * 0.15, type: "spring" }}
        />
      ))}
    </svg>
  );
}
