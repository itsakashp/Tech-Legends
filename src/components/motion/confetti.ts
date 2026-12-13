const COLORS = ["#945dd6", "#13adc7", "#b8f97a", "#f472b6", "#fbbf24"];
const DURATION = 2400;

/** A short burst of confetti from both bottom corners. Skipped for people who prefer reduced motion. */
export function celebrate() {
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement("canvas");
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: "90" });
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  document.body.append(canvas);
  ctx.scale(dpr, dpr);

  const pieces = Array.from({ length: 150 }, (_, i) => {
    const left = i % 2 === 0;
    const angle = ((left ? -62 : -118) * Math.PI) / 180 + (Math.random() - 0.5) * 0.8;
    const speed = 9 + Math.random() * 10;
    return {
      x: left ? -10 : w + 10,
      y: h * 0.9,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.35,
      color: COLORS[i % COLORS.length]!,
      round: i % 3 === 0,
    };
  });

  const start = performance.now();
  let last = start;
  function frame(now: number) {
    const t = now - start;
    const step = Math.min((now - last) / 16.67, 3);
    last = now;
    ctx!.clearRect(0, 0, w, h);
    ctx!.globalAlpha = Math.max(0, 1 - Math.max(0, t - DURATION * 0.6) / (DURATION * 0.4));
    for (const p of pieces) {
      p.vy += 0.28 * step;
      p.vx *= 0.985 ** step;
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.rot += p.spin * step;
      ctx!.save();
      ctx!.translate(p.x, p.y);
      ctx!.rotate(p.rot);
      ctx!.fillStyle = p.color;
      if (p.round) {
        ctx!.beginPath();
        ctx!.arc(0, 0, p.size / 3, 0, Math.PI * 2);
        ctx!.fill();
      } else {
        // Flat ribbons that flutter as they turn.
        ctx!.fillRect(-p.size / 2, (-p.size / 4) * Math.cos(p.rot * 3), p.size, (p.size / 2) * Math.cos(p.rot * 3));
      }
      ctx!.restore();
    }
    if (t < DURATION) requestAnimationFrame(frame);
    else canvas.remove();
  }
  requestAnimationFrame(frame);
}
