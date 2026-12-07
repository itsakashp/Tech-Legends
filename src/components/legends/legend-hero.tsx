"use client";

import { motion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import { useRef } from "react";
import { PortraitFallback } from "./legend-card";
import { portrait } from "@/lib/images/url";

/** Portrait with a slow parallax drift and a glowing frame. */
export function ParallaxPortrait({ image, name }: { image: string | null; name: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.05, 1.18]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, scale: 0.96, filter: "blur(10px)" }}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      className="glow-border relative aspect-[4/5] overflow-hidden rounded-[32px] bg-surface-2 shadow-[0_40px_80px_-30px_var(--glow)]"
    >
      {image ? (
        <motion.div style={{ y, scale }} className="absolute inset-0">
          <Image src={portrait(image)} alt={name} fill priority sizes="(min-width: 1024px) 420px, 100vw" className="skeleton object-cover" />
        </motion.div>
      ) : (
        <PortraitFallback name={name} />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
    </motion.div>
  );
}
