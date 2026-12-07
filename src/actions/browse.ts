"use server";

import { SORTS, type SortId } from "@/lib/constants";
import { listLegends } from "@/lib/queries";

/** Next page of explore results for "load more". */
export async function fetchLegendsPage(params: { q?: string; field?: string; era?: string; sort?: string; page: number }) {
  const sort = SORTS.some((s) => s.id === params.sort) ? (params.sort as SortId) : "timeline";
  const { items, hasMore } = await listLegends({
    q: params.q?.slice(0, 80),
    field: params.field?.slice(0, 60),
    era: params.era?.slice(0, 30),
    sort,
    page: Math.max(1, Math.floor(Number(params.page) || 1)),
  });
  return { items, hasMore };
}
