/**
 * Wikimedia Commons portraits: resolve a file name, download a web-sized rendition and build an
 * attribution line. Only Commons hosts are contacted, so user input can never point the server at
 * arbitrary URLs. Used by the admin bulk import, the Wikidata auto-fill and scripts/curate.ts.
 */
export const WIKIMEDIA_UA = "TechLegends/2.0 (https://techlegends.onrender.com)";
const API = "https://commons.wikimedia.org/w/api.php";

export type CommonsPortrait = {
  bytes: Uint8Array;
  mime: "image/jpeg" | "image/png" | "image/webp";
  ext: "jpg" | "png" | "webp";
  /** File description page, used as the credit link. */
  pageUrl: string;
  /** "Artist · Licence" derived from the file's metadata. */
  credit: string;
};

export const commonsPageUrl = (file: string) =>
  `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(normalizeCommonsFile(file).replace(/ /g, "_"))}`;

/** Accepts "Name.jpg", "File:Name.jpg" or a commons.wikimedia.org/wiki/File:… URL. */
export function normalizeCommonsFile(input: string): string {
  let file = input.trim();
  const fromUrl = file.match(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:(.+)$/i);
  if (fromUrl) file = decodeURIComponent(fromUrl[1]!);
  file = file.replace(/^File:/i, "").replace(/_/g, " ").trim();
  return file;
}

const strip = (html: string | undefined) =>
  (html ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Turns Commons' messy Artist/Licence metadata into a short credit line. */
export function creditFromMetadata(artistHtml: string | undefined, licence: string | undefined): string {
  let artist = strip(artistHtml)
    .replace(/(Unknown (author|photographer))\s*\1/i, "$1")
    .replace(/\s+from\s+[^,]+(,\s*[^,]+)*$/i, "")
    .replace(/,?\s*based on File:.*$/i, "")
    .replace(/^"+|"+$/g, "")
    .trim();
  if (!artist) artist = "Unknown author";
  if (artist.length > 70) artist = `${artist.slice(0, 67).trimEnd()}…`;
  return `${artist} · ${strip(licence) || "see source"}`;
}

/** GET a Wikimedia URL, retrying timeouts, 429s and server errors. */
export async function fetchWithRetry(url: string, attempts = 3, timeoutMs = 20000): Promise<Response> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": WIKIMEDIA_UA }, signal: AbortSignal.timeout(timeoutMs) });
      if (res.ok) return res;
      if (res.status !== 429 && res.status < 500) throw new Error(`HTTP ${res.status}`);
      lastError = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastError = err;
    }
    await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
  }
  throw lastError instanceof Error ? lastError : new Error("Request failed");
}

/** Downloads a ~1600px rendition of a Commons file with its attribution. */
export async function fetchCommonsPortrait(input: string): Promise<CommonsPortrait> {
  const file = normalizeCommonsFile(input);
  if (!file) throw new Error("Missing Commons file name");
  const infoUrl =
    `${API}?action=query&format=json&prop=imageinfo&iiprop=url|mime|extmetadata` +
    `&iiextmetadatafilter=Artist|LicenseShortName&iiurlwidth=1600&titles=${encodeURIComponent(`File:${file}`)}`;
  const info = (await (await fetchWithRetry(infoUrl)).json()) as {
    query?: {
      pages?: Record<
        string,
        {
          missing?: string;
          imageinfo?: {
            url: string;
            thumburl?: string;
            descriptionurl: string;
            extmetadata?: Record<string, { value?: string }>;
          }[];
        }
      >;
    };
  };
  const page = Object.values(info.query?.pages ?? {})[0];
  const ii = page?.imageinfo?.[0];
  if (!page || page.missing !== undefined || !ii) throw new Error(`Commons file not found: ${file}`);

  const res = await fetchWithRetry(ii.thumburl ?? ii.url);
  const type = res.headers.get("content-type") ?? "";
  const kind = type.includes("png")
    ? ({ mime: "image/png", ext: "png" } as const)
    : type.includes("webp")
      ? ({ mime: "image/webp", ext: "webp" } as const)
      : type.includes("jpeg")
        ? ({ mime: "image/jpeg", ext: "jpg" } as const)
        : null;
  if (!kind) throw new Error(`Unsupported image type "${type}" for ${file}`);

  return {
    bytes: new Uint8Array(await res.arrayBuffer()),
    ...kind,
    pageUrl: ii.descriptionurl,
    credit: creditFromMetadata(ii.extmetadata?.Artist?.value, ii.extmetadata?.LicenseShortName?.value),
  };
}
