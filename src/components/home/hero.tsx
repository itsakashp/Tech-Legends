"use client";

import { ArrowRight, ChevronDown, Clock } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Magnetic, RotatingWords, SplitText } from "@/components/motion/primitives";
import { Constellation, type ConstellationNode } from "./constellation";

const DEEDS = [
  "invented the Web",
  "wrote Linux",
  "cracked Enigma",
  "created Python",
  "imagined computing",
  "built the internet",
];

export function Hero({ nodes, count }: { nodes: ConstellationNode[]; count: number }) {
  return (
    <section className="relative isolate flex min-h-[100svh] items-center overflow-hidden pb-24 pt-28">
      <Constellation nodes={nodes} className="absolute inset-0 -z-10" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_50%_at_50%_45%,var(--bg)_10%,transparent_75%)] opacity-90" />

      <div className="pointer-events-none mx-auto w-full max-w-5xl px-5 text-center sm:px-8">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="glass mx-auto inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs text-muted sm:text-sm"
        >
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-lime opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-lime" />
          </span>
          {count} legends and counting · a community tribute
        </motion.p>

        <h1 className="mx-auto mt-7 max-w-4xl font-display text-[clamp(2.6rem,8vw,6.2rem)] font-bold leading-[0.95] tracking-tight [perspective:600px]">
          <SplitText text="The people who" delay={0.1} />
          <br />
          <SplitText text="wrote the future." delay={0.45} className="text-gradient" />
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.9 }}
          className="mx-auto mt-7 max-w-2xl text-[clamp(1.05rem,2.4vw,1.3rem)] leading-relaxed text-muted"
        >
          Meet the minds who <RotatingWords words={DEEDS} className="font-medium text-fg" />.
          <span className="block sm:inline"> Browse their stories, follow the timeline, and add your own heroes.</span>
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.1 }}
          className="pointer-events-auto mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <Magnetic className="w-full sm:w-auto">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/legends">
                Explore the legends <ArrowRight />
              </Link>
            </Button>
          </Magnetic>
          <Magnetic className="w-full sm:w-auto">
            <Button asChild size="lg" variant="secondary" className="w-full sm:w-auto">
              <Link href="/timeline">
                <Clock /> Walk the timeline
              </Link>
            </Button>
          </Magnetic>
        </motion.div>
      </div>

      <motion.a
        href="#discover"
        aria-label="Scroll to discover"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, y: [0, 8, 0] }}
        transition={{ opacity: { delay: 1.6 }, y: { repeat: Infinity, duration: 2.2, ease: "easeInOut" } }}
        className="absolute bottom-24 left-1/2 hidden -translate-x-1/2 rounded-full p-2 text-muted md:block"
      >
        <ChevronDown className="size-6" />
      </motion.a>
    </section>
  );
}
