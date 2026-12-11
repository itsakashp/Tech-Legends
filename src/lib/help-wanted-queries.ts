import "server-only";
import { canModify } from "@/lib/auth/guards";
import type { CurrentUser } from "@/lib/auth/session";
import { openCitationCounts } from "@/lib/citation-queries";
import { getConnectionGraph } from "@/lib/connection-queries";
import { dbConnect } from "@/lib/db";
import { gapsOf, type GapId } from "@/lib/help-wanted";
import { getTimeline } from "@/lib/queries";
import { Legend } from "@/models/Legend";

type Row = { _id: unknown; author?: unknown; images?: unknown[]; about?: string; quote?: string; sourceUrl?: string; sources?: string[] };

const gapsById = async () => {
  await dbConnect();
  const [rows, graph, flags] = await Promise.all([
    Legend.find({}).select("author images about quote sourceUrl sources").lean<Row[]>(),
    getConnectionGraph(),
    openCitationCounts(),
  ]);
  const degree = new Map<string, number>();
  for (const e of graph.edges) for (const id of [e.from, e.to]) degree.set(id, (degree.get(id) ?? 0) + 1);
  return { rows: new Map(rows.map((r) => [String(r._id), r])), degree, flags };
};

/** Every legend with something missing, most gaps first, plus how many legends lack each fact. */
export async function getHelpWanted(viewer: CurrentUser | null) {
  const [legends, { rows, degree, flags }] = await Promise.all([getTimeline(), gapsById()]);
  const items = legends
    .map((legend) => {
      const row = rows.get(legend.id);
      const gaps = gapsOf({
        images: row?.images?.length ?? 0,
        knownFor: legend.knownFor,
        fields: legend.fields,
        about: row?.about ?? "",
        POB: legend.POB,
        quote: row?.quote ?? "",
        sourceUrl: row?.sourceUrl ?? "",
        sources: row?.sources ?? [],
        openFlags: flags.get(legend.id) ?? 0,
        connections: degree.get(legend.id) ?? 0,
      });
      const authorId = row?.author ? String(row.author) : null;
      return { legend, gaps, canEdit: canModify(viewer, authorId) };
    })
    .filter((i) => i.gaps.length > 0)
    .sort((a, b) => b.gaps.length - a.gaps.length || a.legend.name.localeCompare(b.legend.name));
  const counts = {} as Record<GapId, number>;
  for (const i of items) for (const g of i.gaps) counts[g] = (counts[g] ?? 0) + 1;
  return { items, counts, total: legends.length };
}
