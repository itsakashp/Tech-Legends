"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { withTransform } from "@/lib/images/url";
import { PhotoCredit } from "./legend-hero";
import type { LegendImage } from "@/lib/types";

/** Thumbnail strip that opens a swipe- and keyboard-friendly lightbox. */
export function Gallery({ images, name }: { images: LegendImage[]; name: string }) {
  const [index, setIndex] = useState<number | null>(null);
  if (images.length === 0) return null;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((img, i) => (
          <button
            key={img.filename}
            type="button"
            onClick={() => setIndex(i)}
            className="group relative aspect-square overflow-hidden rounded-2xl border border-line"
            aria-label={`Open photo ${i + 1} of ${name}`}
          >
            <Image
              src={withTransform(img.url, "c_fill,g_face,ar_1:1")}
              alt={`${name}, photo ${i + 1}`}
              fill
              sizes="(min-width: 640px) 220px, 45vw"
              className="skeleton object-cover transition duration-500 group-hover:scale-105"
            />
          </button>
        ))}
      </div>
      <Lightbox images={images} name={name} index={index} onIndex={setIndex} />
    </>
  );
}

function Lightbox({
  images,
  name,
  index,
  onIndex,
}: {
  images: LegendImage[];
  name: string;
  index: number | null;
  onIndex: (i: number | null) => void;
}) {
  const [direction, setDirection] = useState(0);
  const start = useRef<number | null>(null);
  const swiped = useRef(false);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = index !== null;

  const go = useCallback(
    (delta: number) => {
      if (index === null) return;
      setDirection(delta);
      onIndex((index + delta + images.length) % images.length);
    },
    [index, images.length, onIndex],
  );

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onIndex(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [open, go, onIndex]);

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${name} photos`}
          data-lenis-prevent
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/90 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            if (swiped.current) swiped.current = false;
            else onIndex(null);
          }}
          onPointerDown={(e) => {
            start.current = e.clientX;
            swiped.current = false;
          }}
          onPointerUp={(e) => {
            if (start.current === null) return;
            const dx = e.clientX - start.current;
            start.current = null;
            if (Math.abs(dx) > 50) {
              swiped.current = true;
              go(dx < 0 ? 1 : -1);
            }
          }}
        >
          <AnimatePresence initial={false} custom={direction} mode="popLayout">
            <motion.div
              key={index}
              custom={direction}
              initial={{ opacity: 0, x: direction * 80, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: direction * -80, scale: 0.96 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-[78vh] w-[92vw] max-w-5xl"
              onClick={(e) => e.stopPropagation()}
            >
              <Image
                src={images[index]!.url}
                alt={`${name}, photo ${index + 1}`}
                fill
                sizes="92vw"
                className="select-none object-contain"
                draggable={false}
              />
            </motion.div>
          </AnimatePresence>

          {images[index!]?.credit && (
            <div className="absolute left-1/2 top-5 max-w-[70vw] -translate-x-1/2" onClick={(e) => e.stopPropagation()}>
              <PhotoCredit image={images[index!]!} />
            </div>
          )}
          <button
            ref={closeRef}
            type="button"
            onClick={() => onIndex(null)}
            className="absolute right-4 top-4 grid size-12 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            aria-label="Close"
          >
            <X />
          </button>
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  go(-1);
                }}
                className="absolute left-3 top-1/2 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:grid"
                aria-label="Previous photo"
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  go(1);
                }}
                className="absolute right-3 top-1/2 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:grid"
                aria-label="Next photo"
              >
                <ChevronRight />
              </button>
              <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-2">
                {images.map((img, i) => (
                  <span
                    key={img.filename}
                    className={`h-1.5 rounded-full transition-all ${i === index ? "w-6 bg-lime" : "w-1.5 bg-white/40"}`}
                  />
                ))}
              </div>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
