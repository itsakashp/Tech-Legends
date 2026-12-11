export type LegendImage = { url: string; filename: string; credit?: string; creditUrl?: string };

export type LegendCardData = {
  id: string;
  slug: string;
  name: string;
  knownFor: string;
  excerpt: string;
  born: string | null;
  died: string | null;
  POB: string;
  fields: string[];
  image: string | null;
  favoriteCount: number;
  commentCount: number;
  featured: boolean;
  /** Excerpt around a search match in the biography (search results only). */
  snippet?: { before: string; match: string; after: string } | null;
};

export type CommentData = {
  id: string;
  text: string;
  createdAt: string;
  editedAt: string | null;
  author: { username: string } | null;
  canModify: boolean;
  /** Hidden pending moderation. Readers who can't moderate it get an empty `text`. */
  hidden: boolean;
  /** Whether the current viewer has already reported it. */
  reported: boolean;
  /** The top-level comment this replies to, if it's a reply. */
  parentId: string | null;
  upvotes: number;
  /** Whether the current viewer has upvoted it. */
  upvoted: boolean;
};

export type LegendDetailData = LegendCardData & {
  about: string;
  quote: string;
  quoteSource: string;
  sourceUrl: string;
  /** Further sources as "Title | https://…" lines. */
  sources: string[];
  wikidataId: string;
  /** Has birthplace coordinates, so it appears on the birthplace map. */
  onMap: boolean;
  awards: string[];
  images: LegendImage[];
  author: { username: string } | null;
  createdAt: string;
  updatedAt: string | null;
  canModify: boolean;
  isFavorite: boolean;
  comments: CommentData[];
};

export type TimelineEntry = Pick<LegendCardData, "id" | "slug" | "name" | "knownFor" | "born" | "died" | "image" | "fields">;

export type SearchEntry = { slug: string; name: string; knownFor: string; year: number | null; image: string | null };

export type Stats = { legends: number; comments: number; contributors: number; firstYear: number | null; lastYear: number | null };

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export type ReportQueueItem = {
  commentId: string;
  text: string;
  hidden: boolean;
  commentedAt: string;
  author: { username: string } | null;
  legend: { name: string; slug: string } | null;
  reports: { reason: string; note: string; reporter: string | null; createdAt: string }[];
};
