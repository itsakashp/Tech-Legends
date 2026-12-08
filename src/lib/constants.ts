export const FIELDS = [
  "Programming Languages",
  "Operating Systems",
  "Web & Internet",
  "Artificial Intelligence",
  "Algorithms & Theory",
  "Cryptography & Security",
  "Hardware",
  "Open Source",
  "Entrepreneurship",
  "Mathematics",
  "Software Engineering",
  "Human-Computer Interaction",
] as const;

export type Field = (typeof FIELDS)[number];

export const ERAS = [
  { id: "pioneers", label: "Pioneers", range: "before 1900", from: -Infinity, to: 1899 },
  { id: "foundations", label: "Foundations", range: "1900–1939", from: 1900, to: 1939 },
  { id: "mainframe", label: "Mainframe & Unix", range: "1940–1959", from: 1940, to: 1959 },
  { id: "pc-internet", label: "PC & Internet", range: "1960–1979", from: 1960, to: 1979 },
  { id: "modern", label: "Modern", range: "1980 onwards", from: 1980, to: Infinity },
] as const;

export type EraId = (typeof ERAS)[number]["id"];

export function eraForYear(year: number | null | undefined) {
  if (year == null || Number.isNaN(year)) return undefined;
  return ERAS.find((era) => year >= era.from && year <= era.to);
}

export const SORTS = [
  { id: "relevance", label: "Best match" },
  { id: "timeline", label: "Birth year" },
  { id: "name", label: "Name A–Z" },
  { id: "newest", label: "Newest" },
  { id: "loved", label: "Most loved" },
  { id: "discussed", label: "Most discussed" },
] as const;

export type SortId = (typeof SORTS)[number]["id"];

export const LIMITS = {
  imagesPerLegend: 6,
  imageBytes: 5 * 1024 * 1024,
  commentChars: 1000,
  aboutChars: 6000,
  knownForChars: 90,
  awards: 8,
  quoteChars: 240,
  pageSize: 12,
} as const;

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const CLOUDINARY_FOLDER = "Tech-Legends";

export const REPORT_REASONS = [
  { id: "spam", label: "Spam or advertising" },
  { id: "harassment", label: "Harassment or hate" },
  { id: "misinformation", label: "False information" },
  { id: "off-topic", label: "Off-topic" },
  { id: "other", label: "Something else" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["id"];

/** Open reports at which a comment is hidden until an admin reviews it. */
export const AUTO_HIDE_REPORTS = 3;
