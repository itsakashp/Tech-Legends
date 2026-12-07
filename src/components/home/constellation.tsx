"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { portrait, withTransform } from "@/lib/images/url";

export type ConstellationNode = { name: string; slug: string; image: string | null };

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  legend?: ConstellationNode;
  img?: HTMLImageElement;
};

const LINK_DISTANCE = 150;

/**
 * Drifting network of points. On larger screens some points are legend portraits that can be hovered
 * and clicked. Pauses when off-screen or hidden, and renders a single still frame for reduced motion.
 */
export function Constellation({ nodes, className }: { nodes: ConstellationNode[]; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const canvas = canvasRef.current;
    const label = labelRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !label) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isDark = () => document.documentElement.classList.contains("dark");
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let raf = 0;
    let running = false;
    let hovered: Particle | null = null;
    const pointer = { x: -9999, y: -9999, active: false };

    function build() {
      const rect = canvas!.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      const large = width >= 768;
      const dust = Math.round(Math.min(70, (width * height) / (large ? 16000 : 11000)));
      const portraits = large ? nodes.filter((n) => n.image).slice(0, 14) : [];
      particles = [];
      const speed = reduce ? 0 : 0.22;
      for (const legend of portraits) {
        const img = new Image();
        img.decoding = "async";
        img.src = withTransform(portrait(legend.image!, "1:1"), "w_96,f_auto,q_auto");
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * speed,
          vy: (Math.random() - 0.5) * speed,
          r: 17 + Math.random() * 6,
          legend,
          img,
        });
      }
      for (let i = 0; i < dust; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * speed * 1.6,
          vy: (Math.random() - 0.5) * speed * 1.6,
          r: 1 + Math.random() * 1.8,
        });
      }
    }

    function step() {
      const dark = isDark();
      ctx!.clearRect(0, 0, width, height);
      for (const p of particles) {
        if (!reduce) {
          if (pointer.active) {
            const dx = pointer.x - p.x;
            const dy = pointer.y - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 180 && dist > 1) {
              const force = (p.legend ? 0.004 : 0.012) * (1 - dist / 180);
              p.vx += dx * force * 0.05;
              p.vy += dy * force * 0.05;
            }
          }
          p.vx *= 0.995;
          p.vy *= 0.995;
          const minSpeed = 0.05;
          if (Math.abs(p.vx) < minSpeed) p.vx += (Math.random() - 0.5) * 0.02;
          if (Math.abs(p.vy) < minSpeed) p.vy += (Math.random() - 0.5) * 0.02;
          if (p !== hovered) {
            p.x += p.vx;
            p.y += p.vy;
          }
          if (p.x < -30) p.x = width + 30;
          if (p.x > width + 30) p.x = -30;
          if (p.y < -30) p.y = height + 30;
          if (p.y > height + 30) p.y = -30;
        }
      }

      // Links
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i]!;
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j]!;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > LINK_DISTANCE * LINK_DISTANCE) continue;
          const alpha = (1 - Math.sqrt(d2) / LINK_DISTANCE) * (dark ? 0.35 : 0.28);
          const grad = ctx!.createLinearGradient(a.x, a.y, b.x, b.y);
          grad.addColorStop(0, `rgba(148, 93, 214, ${alpha})`);
          grad.addColorStop(1, `rgba(19, 173, 199, ${alpha})`);
          ctx!.strokeStyle = grad;
          ctx!.lineWidth = a.legend || b.legend ? 1 : 0.7;
          ctx!.beginPath();
          ctx!.moveTo(a.x, a.y);
          ctx!.lineTo(b.x, b.y);
          ctx!.stroke();
        }
        if (pointer.active) {
          const d = Math.hypot(a.x - pointer.x, a.y - pointer.y);
          if (d < 160) {
            ctx!.strokeStyle = `rgba(184, 249, 122, ${(1 - d / 160) * 0.45})`;
            ctx!.lineWidth = 0.8;
            ctx!.beginPath();
            ctx!.moveTo(a.x, a.y);
            ctx!.lineTo(pointer.x, pointer.y);
            ctx!.stroke();
          }
        }
      }

      // Nodes
      for (const p of particles) {
        if (p.legend && p.img) {
          const r = p === hovered ? p.r * 1.35 : p.r;
          ctx!.save();
          ctx!.shadowColor = "rgba(148, 93, 214, 0.65)";
          ctx!.shadowBlur = p === hovered ? 28 : 14;
          ctx!.beginPath();
          ctx!.arc(p.x, p.y, r + 2, 0, Math.PI * 2);
          ctx!.fillStyle = p === hovered ? "#b8f97a" : dark ? "rgba(167,123,230,0.9)" : "rgba(107,63,176,0.9)";
          ctx!.fill();
          ctx!.restore();
          ctx!.save();
          ctx!.beginPath();
          ctx!.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx!.clip();
          if (p.img.complete && p.img.naturalWidth > 0) {
            ctx!.globalAlpha = p === hovered ? 1 : 0.85;
            ctx!.drawImage(p.img, p.x - r, p.y - r, r * 2, r * 2);
          } else {
            ctx!.fillStyle = dark ? "#161827" : "#eceef6";
            ctx!.fill();
          }
          ctx!.restore();
        } else {
          ctx!.beginPath();
          ctx!.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx!.fillStyle = dark ? "rgba(232,233,243,0.55)" : "rgba(13,14,22,0.35)";
          ctx!.fill();
        }
      }

      if (hovered && hovered.legend) {
        label!.style.opacity = "1";
        label!.style.transform = `translate(${hovered.x}px, ${hovered.y - hovered.r * 1.35 - 14}px) translate(-50%, -100%)`;
        label!.textContent = hovered.legend.name;
      } else {
        label!.style.opacity = "0";
      }
    }

    function loop() {
      step();
      raf = requestAnimationFrame(loop);
    }
    function start() {
      if (running || reduce) return;
      running = true;
      raf = requestAnimationFrame(loop);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    function hitTest(x: number, y: number) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]!;
        if (p.legend && Math.hypot(p.x - x, p.y - y) <= p.r * 1.3) return p;
      }
      return null;
    }

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = e.pointerType === "mouse" && pointer.y >= 0 && pointer.y <= rect.height;
      hovered = pointer.active ? hitTest(pointer.x, pointer.y) : null;
      canvas.style.cursor = hovered ? "pointer" : "default";
      if (reduce) step();
    };
    const onLeave = () => {
      pointer.active = false;
      hovered = null;
    };
    const onClick = () => {
      if (hovered?.legend) router.push(`/legends/${hovered.legend.slug}`);
    };

    build();
    step();
    // Draw again once portraits arrive for the still frame.
    if (reduce) setTimeout(step, 900);

    const io = new IntersectionObserver(([entry]) => (entry?.isIntersecting ? start() : stop()));
    io.observe(canvas);
    const ro = new ResizeObserver(() => {
      build();
      step();
    });
    ro.observe(canvas);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("click", onClick);

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onClick);
    };
  }, [nodes, router]);

  return (
    <div className={className}>
      <canvas ref={canvasRef} className="absolute inset-0 size-full" aria-hidden />
      <div
        ref={labelRef}
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full border border-line bg-glass-strong px-3 py-1 text-xs font-medium text-fg opacity-0 shadow-lg backdrop-blur transition-opacity"
      />
    </div>
  );
}
