"use client";

import { motion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import { useRef, useState } from "react";
import { PortraitFallback, PortraitMorph } from "./legend-card";
import { isClientNavigation } from "@/components/motion/page-transition";
import { portrait } from "@/lib/images/url";
import type { LegendImage } from "@/lib/types";

/**
 * Portrait with a slow parallax drift and a glowing frame. Arriving from a legend card, the card's
 * portrait flies into this frame, so the fade-in only plays on a fresh page load.
 */
export function ParallaxPortrait({ image, name, slug }: { image: LegendImage | null; name: string; slug: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [intro] = useState(() => !isClientNavigation());
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.05, 1.18]);

  return (
    <PortraitMorph slug={slug}>
      <motion.div
        ref={ref}
        initial={intro ? { opacity: 0, scale: 0.96, filter: "blur(10px)" } : false}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="glow-border relative aspect-[4/5] overflow-hidden rounded-[32px] bg-surface-2 shadow-[0_40px_80px_-30px_var(--glow)]"
      >
        {image ? (
          <motion.div style={{ y, scale }} className="absolute inset-0">
            <Image src={portrait(image.url)} alt={name} fill priority sizes="(min-width: 1024px) 420px, 100vw" className="skeleton object-cover" />
          </motion.div>
        ) : (
          <PortraitFallback name={name} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        {image?.credit && <PhotoCredit image={image} className="absolute bottom-3 right-3 max-w-[85%]" />}
      </motion.div>
    </PortraitMorph>
  );
}

export function PhotoCredit({ image, className }: { image: LegendImage; className?: string }) {
  const text = `Photo: ${image.credit}`;
  const cls = `inline-block max-w-full rounded-full bg-black/55 px-2.5 py-1 text-[10px] leading-tight text-white/85 backdrop-blur ${className ?? ""}`;
  return image.creditUrl ? (
    <a href={image.creditUrl} target="_blank" rel="noopener noreferrer" className={`${cls} truncate hover:text-white hover:underline`}>
      {text}
    </a>
  ) : (
    <span className={`${cls} truncate`}>{text}</span>
  );
}
