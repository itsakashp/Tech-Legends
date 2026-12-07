import { getSearchIndex } from "@/lib/queries";

export const dynamic = "force-dynamic";

/** Compact index of every legend for the command palette (filtered client-side). */
export async function GET() {
  const entries = await getSearchIndex();
  return Response.json(entries, { headers: { "Cache-Control": "private, max-age=60" } });
}
