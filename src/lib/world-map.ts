import "server-only";
import { geoEqualEarth, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import land from "world-atlas/land-110m.json";
import type { Coords } from "@/lib/birthplaces";

/** The world drawn once on the server (Equal Earth projection); only the SVG path reaches the browser. */
export const MAP_SIZE = { width: 960, height: 468 } as const;

const projection = geoEqualEarth().fitExtent(
  [
    [4, 4],
    [MAP_SIZE.width - 4, MAP_SIZE.height - 4],
  ],
  { type: "Sphere" },
);

let outline: { land: string; sphere: string } | null = null;

export function worldOutline() {
  if (!outline) {
    const topo = land as unknown as Topology<{ land: GeometryCollection }>;
    const path = geoPath(projection).digits(1);
    outline = { land: path(feature(topo, topo.objects.land)) ?? "", sphere: path({ type: "Sphere" }) ?? "" };
  }
  return outline;
}

export type ViewBox = { x: number; y: number; w: number; h: number };

export const MAP_REGIONS = [
  { id: "world", label: "World", bounds: null },
  { id: "north-america", label: "North America", bounds: [-127, 24, -66, 50] },
  { id: "europe", label: "Europe", bounds: [-11, 36, 31, 60] },
  { id: "asia", label: "Asia", bounds: [68, 4, 146, 46] },
] as const;

/** Each region as a view box with the world map's proportions. */
export function regionBoxes(): { id: string; label: string; box: ViewBox }[] {
  const ratio = MAP_SIZE.width / MAP_SIZE.height;
  return MAP_REGIONS.map(({ id, label, bounds }) => {
    if (!bounds) return { id, label, box: { x: 0, y: 0, w: MAP_SIZE.width, h: MAP_SIZE.height } };
    const [west, south, east, north] = bounds;
    // Project points along the edges, since parallels and meridians curve in Equal Earth.
    const edge: [number, number][] = [];
    for (let i = 0; i <= 10; i++) {
      const lng = west + ((east - west) * i) / 10;
      const lat = south + ((north - south) * i) / 10;
      edge.push([lng, south], [lng, north], [west, lat], [east, lat]);
    }
    const pts = edge.map((p) => projection(p)!);
    let x0 = Math.min(...pts.map((p) => p[0]));
    let x1 = Math.max(...pts.map((p) => p[0]));
    let y0 = Math.min(...pts.map((p) => p[1]));
    let y1 = Math.max(...pts.map((p) => p[1]));
    // Match the world's aspect ratio so the frame doesn't jump between tabs.
    if ((x1 - x0) / (y1 - y0) > ratio) {
      const extra = ((x1 - x0) / ratio - (y1 - y0)) / 2;
      y0 -= extra;
      y1 += extra;
    } else {
      const extra = ((y1 - y0) * ratio - (x1 - x0)) / 2;
      x0 -= extra;
      x1 += extra;
    }
    const r = (n: number) => Math.round(n * 10) / 10;
    return { id, label, box: { x: r(x0), y: r(y0), w: r(x1 - x0), h: r(y1 - y0) } };
  });
}

export function project({ lat, lng }: Coords) {
  const p = projection([lng, lat]);
  return p ? { x: Math.round(p[0] * 10) / 10, y: Math.round(p[1] * 10) / 10 } : null;
}
