import "server-only";
import { Types, type PipelineStage } from "mongoose";
import { cache } from "react";
import { ERAS, LIMITS, type SortId } from "@/lib/constants";
import { dbConnect, isObjectId } from "@/lib/db";
import { excerpt } from "@/lib/format";
import { buildSnippet, escapeRegex, FIELD_WEIGHTS, matchedInHeadline, searchTerms, type SearchField } from "@/lib/search";
import type { CurrentUser } from "@/lib/auth/session";
import { canModify } from "@/lib/auth/guards";
import type {
  LegendCardData,
  LegendDetailData,
  ReportQueueItem,
  SearchEntry,
  Stats,
  TimelineEntry,
} from "@/lib/types";
import { Comment } from "@/models/Comment";
import { Legend } from "@/models/Legend";
import { Report } from "@/models/Report";
import { User } from "@/models/User";

/* Documents created by the v1 app may lack `born`, `slug` or `createdAt`; these expressions fall back to the legacy data. */
const derivedFields: PipelineStage.AddFields = {
  $addFields: {
    bornEff: {
      $ifNull: ["$born", { $dateFromString: { dateString: "$DOB", onError: null, onNull: null } }],
    },
    createdEff: { $ifNull: ["$createdAt", { $toDate: "$_id" }] },
    commentCount: { $size: { $ifNull: ["$comments", []] } },
  },
};

const cardProjection = {
  name: 1,
  slug: 1,
  bornEff: 1,
  died: 1,
  POB: 1,
  knownFor: 1,
  fields: 1,
  favoriteCount: 1,
  commentCount: 1,
  featured: 1,
  image: { $arrayElemAt: ["$images.url", 0] },
  aboutStart: { $substrCP: [{ $ifNull: ["$about", ""] }, 0, 400] },
};

type CardRow = {
  _id: Types.ObjectId;
  name: string;
  slug?: string;
  bornEff?: Date | null;
  died?: Date | null;
  POB?: string;
  knownFor?: string;
  fields?: string[];
  favoriteCount?: number;
  commentCount?: number;
  featured?: boolean;
  image?: string;
  aboutStart?: string;
};

const iso = (d: Date | null | undefined) => (d ? new Date(d).toISOString() : null);

function toCard(row: CardRow): LegendCardData {
  return {
    id: String(row._id),
    slug: row.slug || String(row._id),
    name: row.name,
    knownFor: row.knownFor || "",
    excerpt: excerpt(row.aboutStart || "", 170),
    born: iso(row.bornEff),
    died: iso(row.died),
    POB: row.POB || "",
    fields: row.fields || [],
    image: row.image || null,
    favoriteCount: row.favoriteCount || 0,
    commentCount: row.commentCount || 0,
    featured: Boolean(row.featured),
  };
}

const SORT_STAGES: Record<SortId, Record<string, 1 | -1>> = {
  relevance: { score: -1, bornEff: 1, _id: 1 },
  timeline: { bornEff: 1, _id: 1 },
  name: { name: 1, _id: 1 },
  newest: { createdEff: -1, _id: -1 },
  loved: { favoriteCount: -1, name: 1 },
  discussed: { commentCount: -1, name: 1 },
};

export type ListParams = { q?: string; field?: string; era?: string; sort?: SortId; page?: number };

/** Score expression: for each term, the weight of every field it appears in. */
function relevanceScore(terms: string[]) {
  const parts = terms.flatMap((term) =>
    (Object.keys(FIELD_WEIGHTS) as SearchField[]).map((f) => {
      const regex = escapeRegex(term);
      const hit =
        f === "fields" || f === "awards"
          ? { $anyElementTrue: [{ $map: { input: { $ifNull: [`$${f}`, []] }, as: "x", in: { $regexMatch: { input: "$$x", regex, options: "i" } } } }] }
          : { $regexMatch: { input: { $ifNull: [`$${f}`, ""] }, regex, options: "i" } };
      return { $cond: [hit, FIELD_WEIGHTS[f], 0] };
    }),
  );
  return { $add: parts };
}

export async function listLegends({ q, field, era, sort = "timeline", page = 1 }: ListParams) {
  await dbConnect();
  const match: Record<string, unknown> = {};
  // Every term must appear somewhere: name, achievements, fields, awards, birthplace, quote or biography.
  const terms = q ? searchTerms(q.slice(0, 80)) : [];
  if (terms.length) {
    match.$and = terms.map((term) => {
      const rx = new RegExp(escapeRegex(term), "i");
      return { $or: (Object.keys(FIELD_WEIGHTS) as SearchField[]).map((f) => ({ [f]: rx })) };
    });
  }
  if (field) match.fields = field;
  const eraDef = ERAS.find((e) => e.id === era);
  if (eraDef) {
    const range: Record<string, Date> = {};
    if (Number.isFinite(eraDef.from)) range.$gte = new Date(Date.UTC(eraDef.from, 0, 1));
    if (Number.isFinite(eraDef.to)) range.$lt = new Date(Date.UTC(eraDef.to + 1, 0, 1));
    match.bornEff = range;
  }
  const pageSize = LIMITS.pageSize;
  const safePage = Math.max(1, Math.min(page, 500));
  const effectiveSort: SortId = sort === "relevance" && !terms.length ? "timeline" : sort;
  const [result] = await Legend.aggregate<{ items: (CardRow & { about?: string })[]; total: { n: number }[] }>([
    derivedFields,
    { $match: match },
    ...(terms.length ? [{ $addFields: { score: relevanceScore(terms) } }] : []),
    {
      $facet: {
        items: [
          { $sort: SORT_STAGES[effectiveSort] ?? SORT_STAGES.timeline },
          { $skip: (safePage - 1) * pageSize },
          { $limit: pageSize },
          { $project: { ...cardProjection, ...(terms.length ? { about: 1 } : {}) } },
        ],
        total: [{ $count: "n" }],
      },
    },
  ]).collation({ locale: "en", strength: 2 });
  const total = result?.total[0]?.n ?? 0;
  return {
    items: (result?.items ?? []).map((row) => {
      const card = toCard(row);
      // Show where in the biography the match is when the headline doesn't already explain it.
      if (terms.length && !matchedInHeadline(terms, card.name, card.knownFor)) card.snippet = buildSnippet(row.about ?? "", terms);
      return card;
    }),
    total,
    page: safePage,
    hasMore: safePage * pageSize < total,
  };
}

/** Every legend ordered by birth (small dataset; shared by timeline, search, neighbours, legend of the day). */
export const getTimeline = cache(async (): Promise<LegendCardData[]> => {
  await dbConnect();
  const rows = await Legend.aggregate<CardRow>([
    derivedFields,
    { $sort: { bornEff: 1, _id: 1 } },
    { $project: cardProjection },
  ]);
  return rows.map(toCard);
});

export async function getTimelineEntries(): Promise<TimelineEntry[]> {
  return (await getTimeline()).map(({ id, slug, name, knownFor, born, died, image, fields }) => ({
    id,
    slug,
    name,
    knownFor,
    born,
    died,
    image,
    fields,
  }));
}

export async function getSearchIndex(): Promise<SearchEntry[]> {
  return (await getTimeline()).map((l) => ({
    slug: l.slug,
    name: l.name,
    knownFor: l.knownFor,
    year: l.born ? new Date(l.born).getUTCFullYear() : null,
    image: l.image,
  }));
}

export async function getLegendOfTheDay(date = new Date()): Promise<LegendCardData | null> {
  const all = (await getTimeline()).filter((l) => l.image);
  if (all.length === 0) return null;
  const day = Math.floor(date.getTime() / 86_400_000);
  return all[(day * 7) % all.length] ?? null;
}

export async function getFeatured(limit = 6): Promise<LegendCardData[]> {
  const all = await getTimeline();
  return [...all]
    .filter((l) => l.image)
    .sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) ||
        b.favoriteCount - a.favoriteCount ||
        b.commentCount - a.commentCount ||
        a.name.localeCompare(b.name),
    )
    .slice(0, limit);
}

export const getStats = cache(async (): Promise<Stats> => {
  await dbConnect();
  const [legends, comments, legendAuthors, commentAuthors, timeline] = await Promise.all([
    Legend.countDocuments(),
    Comment.countDocuments(),
    Legend.distinct("author"),
    Comment.distinct("author"),
    getTimeline(),
  ]);
  const contributors = new Set([...legendAuthors, ...commentAuthors].filter(Boolean).map(String)).size;
  const years = timeline.map((l) => (l.born ? new Date(l.born).getUTCFullYear() : null)).filter((y): y is number => y !== null);
  return {
    legends,
    comments,
    contributors,
    firstYear: years.length ? Math.min(...years) : null,
    lastYear: years.length ? Math.max(...years) : null,
  };
});

type DetailDoc = {
  _id: Types.ObjectId;
  birthCoords?: { lat?: number; lng?: number };
  name: string;
  slug?: string;
  DOB?: string;
  born?: Date;
  died?: Date;
  POB?: string;
  about?: string;
  knownFor?: string;
  fields?: string[];
  quote?: string;
  quoteSource?: string;
  sourceUrl?: string;
  sources?: string[];
  wikidataId?: string;
  awards?: string[];
  images?: { url: string; filename: string; credit?: string; creditUrl?: string }[];
  author?: { _id: Types.ObjectId; username: string } | null;
  comments?: Types.ObjectId[];
  featured?: boolean;
  favoriteCount?: number;
  createdAt?: Date;
  updatedAt?: Date;
};

/** Finds a legend by slug, or by its id (v1 URLs). */
export async function findLegendRef(param: string) {
  await dbConnect();
  const filter = isObjectId(param) ? { _id: param } : { slug: param.toLowerCase() };
  return Legend.findOne(filter).select("_id slug author name").lean();
}

/** Current slug of a legend that used to live at `slug` (renamed legends keep working). */
export async function findMovedLegend(slug: string): Promise<string | null> {
  await dbConnect();
  const doc = await Legend.findOne({ previousSlugs: slug.toLowerCase() }).select("slug").lean();
  return doc?.slug ?? null;
}

export async function getLegendDetail(param: string, viewer: CurrentUser | null): Promise<LegendDetailData | null> {
  await dbConnect();
  const filter = isObjectId(param) ? { _id: param } : { slug: param.toLowerCase() };
  const doc = await Legend.findOne(filter).populate("author", "username").lean<DetailDoc>();
  if (!doc) return null;

  const [comments, isFavorite, reportedIds] = await Promise.all([
    Comment.find({ _id: { $in: doc.comments ?? [] } })
      .sort({ _id: -1 })
      .populate("author", "username")
      .lean<
        {
          _id: Types.ObjectId;
          text: string;
          createdAt?: Date;
          editedAt?: Date;
          hidden?: boolean;
          parent?: Types.ObjectId;
          upvotes?: number;
          upvoters?: Types.ObjectId[];
          author?: { _id: Types.ObjectId; username: string } | null;
        }[]
      >(),
    viewer ? User.exists({ _id: viewer.id, favorites: doc._id }) : null,
    viewer ? Report.find({ reporter: viewer.id, comment: { $in: doc.comments ?? [] } }).distinct("comment") : [],
  ]);
  const reported = new Set(reportedIds.map(String));

  const born = doc.born ?? (doc.DOB && !Number.isNaN(Date.parse(doc.DOB)) ? new Date(doc.DOB) : null);
  return {
    ...toCard({
      ...doc,
      bornEff: born,
      image: doc.images?.[0]?.url,
      commentCount: comments.length,
      aboutStart: doc.about?.slice(0, 400),
    }),
    about: doc.about || "",
    quote: doc.quote || "",
    quoteSource: doc.quoteSource || "",
    sourceUrl: doc.sourceUrl || "",
    sources: doc.sources ?? [],
    wikidataId: doc.wikidataId || "",
    onMap: typeof doc.birthCoords?.lat === "number",
    awards: doc.awards ?? [],
    images: (doc.images ?? []).map(({ url, filename, credit, creditUrl }) => ({
      url,
      filename,
      ...(credit ? { credit } : {}),
      ...(creditUrl ? { creditUrl } : {}),
    })),
    author: doc.author ? { username: doc.author.username } : null,
    createdAt: (doc.createdAt ?? doc._id.getTimestamp()).toISOString(),
    updatedAt: iso(doc.updatedAt),
    canModify: canModify(viewer, doc.author?._id),
    isFavorite: Boolean(isFavorite),
    comments: comments.map((c) => {
      const mayModify = canModify(viewer, c.author?._id);
      const hidden = Boolean(c.hidden);
      return {
        id: String(c._id),
        // Hidden comments are withheld from everyone except their author and admins.
        text: hidden && !mayModify ? "" : c.text,
        createdAt: (c.createdAt ?? c._id.getTimestamp()).toISOString(),
        editedAt: iso(c.editedAt),
        author: c.author ? { username: c.author.username } : null,
        canModify: mayModify,
        hidden,
        reported: reported.has(String(c._id)),
        parentId: c.parent ? String(c.parent) : null,
        upvotes: c.upvotes ?? 0,
        upvoted: Boolean(viewer && c.upvoters?.some((id) => String(id) === viewer.id)),
      };
    }),
  };
}

export async function getNeighbors(id: string) {
  const all = await getTimeline();
  const index = all.findIndex((l) => l.id === id);
  if (index === -1) return { prev: null, next: null };
  return { prev: all[index - 1] ?? null, next: all[index + 1] ?? null };
}

export async function getRelated(legend: Pick<LegendCardData, "id" | "fields" | "born">, limit = 4) {
  const all = (await getTimeline()).filter((l) => l.id !== legend.id);
  const year = legend.born ? new Date(legend.born).getUTCFullYear() : 1950;
  const score = (l: LegendCardData) => {
    const shared = l.fields.filter((f) => legend.fields.includes(f)).length;
    const distance = l.born ? Math.abs(new Date(l.born).getUTCFullYear() - year) : 200;
    return shared * 100 - distance;
  };
  return all.sort((a, b) => score(b) - score(a)).slice(0, limit);
}

export async function getProfile(username: string) {
  await dbConnect();
  const user = await User.findOne({ username })
    .collation({ locale: "en", strength: 2 })
    .select("username bio role favorites createdAt")
    .lean<{ _id: Types.ObjectId; username: string; bio?: string; role?: string; favorites?: Types.ObjectId[]; createdAt?: Date }>();
  if (!user) return null;
  const all = await getTimeline();
  const [authoredIds, commentCount] = await Promise.all([
    Legend.find({ author: user._id }).distinct("_id"),
    Comment.countDocuments({ author: user._id }),
  ]);
  const authored = new Set(authoredIds.map(String));
  const favorites = new Set((user.favorites ?? []).map(String));
  return {
    id: String(user._id),
    username: user.username,
    bio: user.bio || "",
    role: user.role === "admin" ? "admin" : "user",
    joined: (user.createdAt ?? user._id.getTimestamp()).toISOString(),
    legends: all.filter((l) => authored.has(l.id)),
    favorites: all.filter((l) => favorites.has(l.id)),
    commentCount,
  };
}

export type ProfileData = NonNullable<Awaited<ReturnType<typeof getProfile>>>;

/** Raw editable fields for the edit form. */
export async function getLegendForEdit(param: string) {
  await dbConnect();
  const filter = isObjectId(param) ? { _id: param } : { slug: param.toLowerCase() };
  const doc = await Legend.findOne(filter).lean<DetailDoc>();
  if (!doc) return null;
  const born = doc.born ?? (doc.DOB && !Number.isNaN(Date.parse(doc.DOB)) ? new Date(doc.DOB) : null);
  return {
    id: String(doc._id),
    slug: doc.slug || String(doc._id),
    authorId: doc.author ? String(doc.author) : null,
    values: {
      name: doc.name,
      born: born ? born.toISOString().slice(0, 10) : "",
      died: doc.died ? new Date(doc.died).toISOString().slice(0, 10) : "",
      POB: doc.POB || "",
      knownFor: doc.knownFor || "",
      fields: doc.fields ?? [],
      about: doc.about || "",
      quote: doc.quote || "",
      quoteSource: doc.quoteSource || "",
      sourceUrl: doc.sourceUrl || "",
      sources: (doc.sources ?? []).join("\n"),
      awards: (doc.awards ?? []).join("\n"),
      wikidataId: doc.wikidataId || "",
      images: (doc.images ?? []).map(({ url, filename, credit, creditUrl }) => ({
        url,
        filename,
        ...(credit ? { credit } : {}),
        ...(creditUrl ? { creditUrl } : {}),
      })),
    },
  };
}

/** Open reports grouped by comment, most recently reported first. */
export async function getReportQueue(): Promise<ReportQueueItem[]> {
  await dbConnect();
  const reports = await Report.find({ status: "open" })
    .sort({ createdAt: -1 })
    .limit(500)
    .populate("reporter", "username")
    .lean<
      {
        comment: Types.ObjectId;
        reason: string;
        note?: string;
        createdAt: Date;
        reporter?: { username: string } | null;
      }[]
    >();
  if (reports.length === 0) return [];

  const ids = [...new Set(reports.map((r) => String(r.comment)))];
  const comments = await Comment.find({ _id: { $in: ids } })
    .populate("author", "username")
    .populate("legend", "name slug")
    .lean<
      {
        _id: Types.ObjectId;
        text: string;
        hidden?: boolean;
        createdAt?: Date;
        author?: { username: string } | null;
        legend?: { _id: Types.ObjectId; name: string; slug?: string } | null;
      }[]
    >();
  const byId = new Map(comments.map((c) => [String(c._id), c]));

  return ids.flatMap((id) => {
    const c = byId.get(id);
    if (!c) return [];
    return [
      {
        commentId: id,
        text: c.text,
        hidden: Boolean(c.hidden),
        commentedAt: (c.createdAt ?? c._id.getTimestamp()).toISOString(),
        author: c.author ? { username: c.author.username } : null,
        legend: c.legend ? { name: c.legend.name, slug: c.legend.slug || String(c.legend._id) } : null,
        reports: reports
          .filter((r) => String(r.comment) === id)
          .map((r) => ({
            reason: r.reason,
            note: r.note || "",
            reporter: r.reporter?.username ?? null,
            createdAt: r.createdAt.toISOString(),
          })),
      },
    ];
  });
}
