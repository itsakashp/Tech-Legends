"use client";

import { ArrowUpRight, Maximize, Minus, Plus, Search, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  CONNECTION_KINDS,
  groupConnections,
  layoutGraph,
  type ConnectionEdge,
  type ConnectionKind,
} from "@/lib/connections";
import type { GraphNode } from "@/lib/connection-queries";
import { lifespanLabel } from "@/lib/format";
import { portrait, withTransform } from "@/lib/images/url";
import { KIND_TEXT } from "./legend-connections";

type Api = { redraw: () => void; center: (index: number, scale?: number) => void; zoom: (factor: number) => void; fit: () => void };

const KIND_DOT: Record<ConnectionKind, string> = {
  influenced: "bg-violet",
  mentored: "bg-lime",
  collaborated: "bg-cyan",
  cofounded: "bg-amber",
};

/** "John von Neumann" → "von Neumann", "Edgar F. Codd" → "Codd": short labels for the zoomed-out view. */
export function surname(name: string) {
  const words = name.trim().split(/\s+/);
  let i = words.length - 1;
  while (i > 0 && /^(van|von|de|der|da|di|du|le|la)$/i.test(words[i - 1]!)) i--;
  return words.slice(i).join(" ");
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w))
    .map((w) => w[0])
    .slice(0, 2)
    .join("");

/**
 * Interactive network of legends. Drag to pan, pinch or use the buttons to zoom, drag a portrait to
 * move it, tap one to see its connections. Everything on the canvas is also listed in plain HTML
 * below it for keyboard and screen reader users.
 */
export function ConnectionGraph({ nodes, edges, focus }: { nodes: GraphNode[]; edges: ConnectionEdge[]; focus?: string }) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const apiRef = useRef<Api | null>(null);
  const index = useMemo(() => new Map(nodes.map((n, i) => [n.id, i])), [nodes]);
  const focusIndex = focus ? nodes.findIndex((n) => n.slug === focus) : -1;
  const [selected, setSelected] = useState<number | null>(focusIndex >= 0 ? focusIndex : null);
  const [kinds, setKinds] = useState<Set<ConnectionKind>>(() => new Set(CONNECTION_KINDS.map((k) => k.id)));
  const [query, setQuery] = useState("");
  const selectedRef = useRef(selected);
  const kindsRef = useRef(kinds);

  const links = useMemo(
    () => edges.map((e) => ({ ...e, a: index.get(e.from)!, b: index.get(e.to)! })).filter((e) => e.a !== undefined && e.b !== undefined),
    [edges, index],
  );
  const degree = useMemo(() => {
    const d = nodes.map(() => 0);
    for (const l of links) {
      d[l.a]!++;
      d[l.b]!++;
    }
    return d;
  }, [nodes, links]);

  useEffect(() => {
    selectedRef.current = selected;
    kindsRef.current = kinds;
    apiRef.current?.redraw();
  }, [selected, kinds]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || nodes.length === 0) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rect0 = canvas.getBoundingClientRect();
    const layout = layoutGraph(
      nodes.length,
      links.map((l) => [l.a, l.b]),
      { aspect: Math.max(0.6, Math.min(2, rect0.width / Math.max(rect0.height, 1))) },
    );
    const pos = layout.map((p) => ({ ...p }));
    const radius = degree.map((d) => 26 + 5 * Math.sqrt(Math.max(d - 1, 0)));
    const images = nodes.map((n) => {
      if (!n.image) return null;
      const img = new window.Image();
      img.decoding = "async";
      img.onload = () => requestDraw();
      img.src = withTransform(portrait(n.image, "1:1"), "w_120,f_auto,q_auto");
      return img;
    });

    let width = 0;
    let height = 0;
    let dpr = 1;
    const view = { scale: 1, tx: 0, ty: 0 };
    let touched = false; // the visitor has panned or zoomed; don't refit on resize
    let hovered: number | null = null;
    let progress = reduce ? 1 : 0; // entrance animation from the centre
    let frame = 0;

    const toWorld = (x: number, y: number) => ({ x: (x - view.tx) / view.scale, y: (y - view.ty) / view.scale });
    const at = (i: number) => {
      const e = 1 - Math.pow(1 - progress, 3);
      return { x: pos[i]!.x * e, y: pos[i]!.y * e };
    };

    function fit() {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      pos.forEach((p, i) => {
        minX = Math.min(minX, p.x - radius[i]!);
        maxX = Math.max(maxX, p.x + radius[i]!);
        minY = Math.min(minY, p.y - radius[i]!);
        maxY = Math.max(maxY, p.y + radius[i]! + 18);
      });
      const pad = width < 640 ? 16 : 48;
      const hint = 40; // room for the hint line along the bottom edge
      const scale = Math.min((width - pad * 2) / (maxX - minX), (height - pad * 2 - hint) / (maxY - minY), 1.4);
      view.scale = Math.max(scale, 0.15);
      view.tx = width / 2 - ((minX + maxX) / 2) * view.scale;
      view.ty = (height - hint) / 2 - ((minY + maxY) / 2) * view.scale;
    }

    function center(i: number, scale?: number) {
      if (scale) view.scale = scale;
      view.tx = width / 2 - pos[i]!.x * view.scale;
      view.ty = height / 2 - pos[i]!.y * view.scale;
      touched = true;
      requestDraw();
    }

    function zoomAt(factor: number, sx: number, sy: number) {
      const next = Math.max(0.15, Math.min(4, view.scale * factor));
      const w = toWorld(sx, sy);
      view.scale = next;
      view.tx = sx - w.x * next;
      view.ty = sy - w.y * next;
      touched = true;
      requestDraw();
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      if (!touched) fit();
      requestDraw();
    }

    function requestDraw() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function draw() {
      frame = 0;
      const css = getComputedStyle(document.documentElement);
      const color = (name: string) => css.getPropertyValue(`--${name}`).trim();
      const kindColor: Record<ConnectionKind, string> = {
        influenced: color("violet"),
        mentored: color("lime"),
        collaborated: color("cyan"),
        cofounded: color("amber"),
      };
      const sel = selectedRef.current;
      const active = kindsRef.current;
      const neighbours = new Set<number>();
      if (sel !== null) {
        for (const l of links) {
          if (!active.has(l.kind)) continue;
          if (l.a === sel) neighbours.add(l.b);
          if (l.b === sel) neighbours.add(l.a);
        }
      }
      const lit = (i: number) => sel === null || i === sel || neighbours.has(i);

      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.clearRect(0, 0, width, height);
      ctx!.setTransform(dpr * view.scale, 0, 0, dpr * view.scale, dpr * view.tx, dpr * view.ty);
      const px = 1 / view.scale;

      // Edges, with arrowheads for directed kinds.
      for (const l of links) {
        if (!active.has(l.kind)) continue;
        const a = at(l.a);
        const b = at(l.b);
        const incident = sel !== null && (l.a === sel || l.b === sel);
        ctx!.globalAlpha = sel === null ? 0.7 : incident ? 0.95 : 0.08;
        ctx!.strokeStyle = kindColor[l.kind];
        ctx!.lineWidth = (incident ? 2.4 : 1.5) * px;
        ctx!.beginPath();
        ctx!.moveTo(a.x, a.y);
        ctx!.lineTo(b.x, b.y);
        ctx!.stroke();
        const symmetric = l.kind === "collaborated" || l.kind === "cofounded";
        if (!symmetric) {
          const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          const ux = (b.x - a.x) / d;
          const uy = (b.y - a.y) / d;
          const tipX = b.x - ux * (radius[l.b]! + 4 * px);
          const tipY = b.y - uy * (radius[l.b]! + 4 * px);
          const size = 9 * px;
          ctx!.fillStyle = kindColor[l.kind];
          ctx!.beginPath();
          ctx!.moveTo(tipX, tipY);
          ctx!.lineTo(tipX - ux * size - uy * size * 0.55, tipY - uy * size + ux * size * 0.55);
          ctx!.lineTo(tipX - ux * size + uy * size * 0.55, tipY - uy * size - ux * size * 0.55);
          ctx!.closePath();
          ctx!.fill();
        }
      }

      // Portraits.
      const showLabels = view.scale >= 0.35;
      const fullNames = view.scale >= 0.95;
      nodes.forEach((n, i) => {
        const p = at(i);
        const r = radius[i]! * (i === hovered ? 1.12 : 1);
        ctx!.globalAlpha = lit(i) ? 1 : 0.22;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, r + 2.5 * px, 0, Math.PI * 2);
        ctx!.fillStyle = i === sel ? color("lime") : neighbours.has(i) || i === hovered ? color("violet") : color("line");
        ctx!.fill();
        ctx!.save();
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx!.clip();
        const img = images[i];
        if (img && img.complete && img.naturalWidth > 0) {
          ctx!.drawImage(img, p.x - r, p.y - r, r * 2, r * 2);
        } else {
          ctx!.fillStyle = color("surface-2");
          ctx!.fill();
          ctx!.fillStyle = color("muted");
          ctx!.font = `600 ${r * 0.7}px ui-sans-serif, system-ui, sans-serif`;
          ctx!.textAlign = "center";
          ctx!.textBaseline = "middle";
          ctx!.fillText(initials(n.name), p.x, p.y);
        }
        ctx!.restore();
      });

      // Names under the portraits: full names when zoomed in, surnames when zoomed out, and always
      // the full names around the selection.
      ctx!.textAlign = "center";
      ctx!.textBaseline = "top";
      ctx!.lineJoin = "round";
      nodes.forEach((n, i) => {
        const emphasised = i === sel || i === hovered || neighbours.has(i);
        if (!emphasised && (!showLabels || !lit(i))) return;
        const p = at(i);
        const text = emphasised || fullNames ? n.name : surname(n.name);
        ctx!.globalAlpha = 1;
        ctx!.font = `${i === sel ? 600 : 500} ${(emphasised ? 12.5 : 11) * px}px ui-sans-serif, system-ui, sans-serif`;
        ctx!.lineWidth = 4 * px;
        ctx!.strokeStyle = color("bg");
        ctx!.strokeText(text, p.x, p.y + radius[i]! + 5 * px);
        ctx!.fillStyle = emphasised ? color("fg") : color("muted");
        ctx!.fillText(text, p.x, p.y + radius[i]! + 5 * px);
      });
      ctx!.globalAlpha = 1;

      if (progress < 1) {
        progress = Math.min(1, progress + 1 / 45);
        requestDraw();
      }
    }

    function hit(sx: number, sy: number): number | null {
      const w = toWorld(sx, sy);
      for (let i = nodes.length - 1; i >= 0; i--) {
        if (Math.hypot(pos[i]!.x - w.x, pos[i]!.y - w.y) <= radius[i]! + 6 / view.scale) return i;
      }
      return null;
    }

    // Pointer handling: one pointer pans or drags a portrait, two pointers pinch-zoom.
    const pointers = new Map<number, { x: number; y: number }>();
    let drag: { node: number | null; startX: number; startY: number; moved: boolean } | null = null;
    let pinch: { dist: number } | null = null;
    const local = (e: PointerEvent) => {
      const r = canvas!.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    function onDown(e: PointerEvent) {
      canvas!.setPointerCapture(e.pointerId);
      const p = local(e);
      pointers.set(e.pointerId, p);
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = { dist: Math.hypot(a!.x - b!.x, a!.y - b!.y) };
        drag = null;
      } else {
        drag = { node: hit(p.x, p.y), startX: p.x, startY: p.y, moved: false };
      }
    }

    function onMove(e: PointerEvent) {
      const p = local(e);
      const prev = pointers.get(e.pointerId);
      if (prev) pointers.set(e.pointerId, p);
      if (pinch && pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        zoomAt(dist / pinch.dist, (a!.x + b!.x) / 2, (a!.y + b!.y) / 2);
        pinch.dist = dist;
        return;
      }
      if (drag && prev) {
        if (Math.hypot(p.x - drag.startX, p.y - drag.startY) > 4) drag.moved = true;
        if (!drag.moved) return;
        if (drag.node !== null) {
          pos[drag.node]!.x += (p.x - prev.x) / view.scale;
          pos[drag.node]!.y += (p.y - prev.y) / view.scale;
        } else {
          view.tx += p.x - prev.x;
          view.ty += p.y - prev.y;
          touched = true;
        }
        requestDraw();
        return;
      }
      if (e.pointerType === "mouse") {
        const h = hit(p.x, p.y);
        if (h !== hovered) {
          hovered = h;
          canvas!.style.cursor = h === null ? "grab" : "pointer";
          requestDraw();
        }
      }
    }

    function onUp(e: PointerEvent) {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (drag && !drag.moved) setSelected(drag.node);
      drag = null;
    }

    function onWheel(e: WheelEvent) {
      // Only zoom on pinch gestures (reported with ctrlKey) or ctrl/⌘ + wheel, so the page still scrolls.
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const p = { x: e.clientX - canvas!.getBoundingClientRect().left, y: e.clientY - canvas!.getBoundingClientRect().top };
      zoomAt(Math.exp(-e.deltaY * 0.01), p.x, p.y);
    }

    function onDblClick(e: MouseEvent) {
      const r = canvas!.getBoundingClientRect();
      const i = hit(e.clientX - r.left, e.clientY - r.top);
      if (i !== null) router.push(`/legends/${nodes[i]!.slug}`);
    }

    function onLeave() {
      if (hovered !== null) {
        hovered = null;
        requestDraw();
      }
    }

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("dblclick", onDblClick);
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const themeObserver = new MutationObserver(requestDraw);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    resize();
    // Arriving with ?focus=… centres on that legend.
    if (selectedRef.current !== null) center(selectedRef.current, Math.max(view.scale, 1));

    apiRef.current = {
      redraw: requestDraw,
      center,
      zoom: (factor) => zoomAt(factor, width / 2, height / 2),
      fit: () => {
        fit();
        touched = false;
        requestDraw();
      },
    };

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      themeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("dblclick", onDblClick);
      apiRef.current = null;
    };
  }, [nodes, links, degree, router]);

  const select = (i: number) => {
    setSelected(i);
    apiRef.current?.center(i);
  };

  const node = selected !== null ? nodes[selected] : undefined;
  const groups = useMemo(
    () =>
      node
        ? groupConnections(
            node.id,
            edges.filter((e) => kinds.has(e.kind)),
            (id) => nodes[index.get(id) ?? -1],
          )
        : [],
    [node, edges, kinds, nodes, index],
  );
  const matches = query.trim()
    ? nodes
        .map((n, i) => ({ n, i }))
        .filter(({ n }) => n.name.toLowerCase().includes(query.trim().toLowerCase()))
        .slice(0, 6)
    : [];
  const counts = useMemo(() => {
    const c = new Map<ConnectionKind, number>();
    for (const e of edges) c.set(e.kind, (c.get(e.kind) ?? 0) + 1);
    return c;
  }, [edges]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Show connection types">
          {CONNECTION_KINDS.map((k) => {
            const on = kinds.has(k.id);
            return (
              <button
                key={k.id}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  setKinds((prev) => {
                    const next = new Set(prev);
                    if (on) next.delete(k.id);
                    else next.add(k.id);
                    return next;
                  })
                }
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm transition",
                  on ? "border-line bg-surface-2 text-fg" : "border-line text-muted opacity-60 hover:opacity-100",
                )}
              >
                <span className={cn("size-2.5 rounded-full", KIND_DOT[k.id])} />
                {k.symmetric ? k.outLabel : `${k.outLabel} →`}
                <span className="font-mono text-xs text-muted">{counts.get(k.id) ?? 0}</span>
              </button>
            );
          })}
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a legend"
            aria-label="Find a legend in the graph"
            className="h-10 w-full rounded-full border border-line bg-surface/60 pl-10 pr-4 text-sm outline-none transition focus:border-violet"
          />
          {matches.length > 0 && (
            <ul className="glass absolute inset-x-0 top-12 z-20 overflow-hidden rounded-2xl !bg-glass-strong shadow-xl">
              {matches.map(({ n, i }) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => {
                      select(i);
                      setQuery("");
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm transition hover:bg-surface-2"
                  >
                    {n.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="glass relative h-[62vh] min-h-[380px] overflow-hidden rounded-[28px] lg:h-[70vh]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--dot)_1px,transparent_1px)] [background-size:22px_22px]" />
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={`Network of ${nodes.length} legends and ${edges.length} connections. The same connections are listed below.`}
            className="relative size-full cursor-grab touch-none select-none"
          />
          <div className="absolute bottom-3 right-3 flex flex-col gap-1.5">
            <GraphButton label="Zoom in" onClick={() => apiRef.current?.zoom(1.3)}>
              <Plus className="size-4" />
            </GraphButton>
            <GraphButton label="Zoom out" onClick={() => apiRef.current?.zoom(1 / 1.3)}>
              <Minus className="size-4" />
            </GraphButton>
            <GraphButton label="Fit everyone" onClick={() => apiRef.current?.fit()}>
              <Maximize className="size-4" />
            </GraphButton>
          </div>
          {!node && (
            <p className="pointer-events-none absolute bottom-3 left-4 right-16 text-xs text-muted">
              Tap a portrait to see who they&apos;re connected to. Drag to move around.
            </p>
          )}
        </div>

        <aside className="glass min-h-40 rounded-[28px] p-5" aria-live="polite">
          {node ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-surface-2">
                  {node.image && <Image src={portrait(node.image, "1:1")} alt="" fill sizes="64px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-semibold leading-tight">{node.name}</p>
                  <p className="mt-1 font-mono text-xs text-muted">{lifespanLabel(node.born, node.died)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="grid size-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-fg"
                  aria-label="Clear selection"
                >
                  <X className="size-4" />
                </button>
              </div>
              {node.knownFor && <p className="text-sm text-muted">{node.knownFor}</p>}
              <Link
                href={`/legends/${node.slug}`}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-fg underline-offset-4 hover:underline"
              >
                Open their page <ArrowUpRight className="size-4" />
              </Link>
              <div className="space-y-3 border-t border-line pt-4">
                {groups.map((g) => (
                  <div key={g.label}>
                    <p className={cn("font-mono text-[11px] uppercase tracking-[0.18em]", KIND_TEXT[g.kind])}>{g.label}</p>
                    <ul className="mt-1.5 space-y-1.5">
                      {g.items.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => select(index.get(item.other.id)!)}
                            className="text-left text-sm font-medium underline-offset-4 hover:underline"
                          >
                            {item.other.name}
                          </button>
                          {item.note && <p className="text-xs leading-snug text-muted">{item.note}</p>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                {groups.length === 0 && <p className="text-sm text-muted">No connections of the selected types.</p>}
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-sm text-muted">
              <p className="font-medium text-fg">How to read it</p>
              <ul className="space-y-2">
                {CONNECTION_KINDS.map((k) => (
                  <li key={k.id} className="flex items-center gap-2">
                    <span className={cn("h-0.5 w-6 rounded-full", KIND_DOT[k.id])} />
                    {k.symmetric ? k.outLabel : `${k.outLabel} (arrow points to the second person)`}
                  </li>
                ))}
              </ul>
              <p>Bigger portraits have more connections. Double-click one to open their page.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function GraphButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="glass grid size-10 place-items-center rounded-full !bg-glass-strong text-fg transition hover:bg-surface-2"
    >
      {children}
    </button>
  );
}
