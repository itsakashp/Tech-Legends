import type { IncomingMessage, OutgoingHttpHeaders, ServerResponse } from "node:http";
import { getBotType } from "next/dist/shared/lib/router/utils/is-bot.js";

type Entry = { headers: OutgoingHttpHeaders; body: Buffer; size: number; expires: number };

export type PageCacheOptions = {
  /** Total size of everything kept. The least recently used pages are dropped first. */
  maxBytes: number;
  /** Larger responses are never kept. */
  maxEntryBytes: number;
  pageTtlMs: number;
  /** Social preview images: costly to draw, and they rarely change. */
  imageTtlMs: number;
};

/** Pages that look the same to everyone who is signed out. Anything not listed here is never cached. */
const PUBLIC_PAGE =
  /^\/(?:$|(?:feed|sitemap)\.xml$|(?:born|collections|compare|connections|contributors|degrees|embed|fields|help-wanted|legends|map|milestones|play|timeline|u|widgets)(?:\/|$))/;
const FORM_PAGE = /^\/legends\/(?:new|[^/]+\/(?:edit|suggest))\/?$/;

/** Request headers that change what Next.js sends back (the ones it lists in `Vary`). */
const NEXT_HEADERS = ["rsc", "next-router-state-tree", "next-router-prefetch", "next-router-segment-prefetch", "next-url"];
const KNOWN_VARY = new Set([...NEXT_HEADERS, "accept-encoding"]);

const CACHEABLE_TYPE = /^(?:text\/html|text\/x-component|image\/|application\/(?:rss\+)?xml)/;
/** Describe one connection or one moment rather than the page, so they are not replayed. */
const SKIPPED_HEADERS = new Set(["connection", "content-length", "date", "keep-alive", "transfer-encoding"]);

/** True when the request carries any cookie that isn't Cloudflare's own, such as the sign-in session. */
function hasCookies(req: IncomingMessage): boolean {
  return (req.headers.cookie ?? "").split(";").some((c) => c.trim() !== "" && !/^\s*(?:__cf|cf_)/.test(c));
}

const acceptsGzip = (req: IncomingMessage) => /\bgzip\b/.test(String(req.headers["accept-encoding"] ?? ""));

/** Identifies a response that can be shared between visitors, or null when it can't be. */
export function cacheKey(req: IncomingMessage): string | null {
  const url = req.url ?? "/";
  const path = url.split("?", 1)[0];
  if (req.method !== "GET" || !PUBLIC_PAGE.test(path) || FORM_PAGE.test(path)) return null;
  if (hasCookies(req) || req.headers.authorization) return null;
  return JSON.stringify([
    req.headers.host,
    url,
    acceptsGzip(req),
    // Link preview bots get their metadata in <head>; browsers may get it streamed in later.
    getBotType(req.headers["user-agent"] ?? "") ?? null,
    ...NEXT_HEADERS.map((h) => req.headers[h] ?? null),
  ]);
}

/** Keeps recently built pages in memory and replays them to other signed-out visitors. */
export class PageCache {
  #options: PageCacheOptions;
  #entries = new Map<string, Entry>();
  #bytes = 0;
  #generation = 0;

  constructor(options: PageCacheOptions) {
    this.#options = options;
  }

  get bytes() {
    return this.#bytes;
  }

  get size() {
    return this.#entries.size;
  }

  /** Answers from the cache. Returns false when the page has to be built. */
  send(key: string, res: ServerResponse): boolean {
    const entry = this.#entries.get(key);
    if (!entry) return false;
    this.#delete(key);
    if (entry.expires <= Date.now()) return false;
    this.#add(key, entry); // back in as the most recently used
    res.writeHead(200, { ...entry.headers, "x-page-cache": "hit", "content-length": entry.body.length });
    res.end(entry.body);
    return true;
  }

  /** Copies the response as it is sent, and keeps it if it turns out to be shareable. */
  record(key: string, req: IncomingMessage, res: ServerResponse): void {
    // Only gzip and plain are told apart in the key, so only offer those to Next.js.
    if (acceptsGzip(req)) req.headers["accept-encoding"] = "gzip";
    else delete req.headers["accept-encoding"];

    const generation = this.#generation;
    let chunks: Buffer[] | null = [];
    let size = 0;
    const keep = (chunk: unknown, encoding: unknown) => {
      if (!chunks || chunk == null || typeof chunk === "function") return;
      const copy =
        typeof chunk === "string"
          ? Buffer.from(chunk, typeof encoding === "string" ? (encoding as BufferEncoding) : "utf8")
          : Buffer.from(chunk as Uint8Array);
      size += copy.length;
      if (size > this.#options.maxEntryBytes) chunks = null;
      else chunks.push(copy);
    };

    const { write, end } = res;
    res.write = ((...args: Parameters<typeof write>) => {
      keep(args[0], args[1]);
      return write.apply(res, args);
    }) as typeof write;
    res.end = ((...args: Parameters<typeof end>) => {
      keep(args[0], args[1]);
      const result = end.apply(res, args);
      // A change made while this page was being built may be missing from it.
      if (chunks && generation === this.#generation && isShareable(res)) this.#store(key, res, Buffer.concat(chunks));
      chunks = null;
      return result;
    }) as typeof end;
  }

  /** Forgets every page, including ones being built right now. */
  clear(): void {
    this.#generation++;
    this.#entries.clear();
    this.#bytes = 0;
  }

  #store(key: string, res: ServerResponse, body: Buffer) {
    const headers = Object.fromEntries(Object.entries(res.getHeaders()).filter(([name]) => !SKIPPED_HEADERS.has(name)));
    const isImage = String(res.getHeader("content-type")).startsWith("image/");
    const ttl = isImage ? this.#options.imageTtlMs : this.#options.pageTtlMs;
    this.#delete(key);
    this.#add(key, { headers, body, size: body.length + key.length + 1024, expires: Date.now() + ttl });
    for (const oldest of this.#entries.keys()) {
      if (this.#bytes <= this.#options.maxBytes) break;
      this.#delete(oldest);
    }
  }

  #add(key: string, entry: Entry) {
    this.#entries.set(key, entry);
    this.#bytes += entry.size;
  }

  #delete(key: string) {
    const entry = this.#entries.get(key);
    if (!entry) return;
    this.#entries.delete(key);
    this.#bytes -= entry.size;
  }
}

function isShareable(res: ServerResponse): boolean {
  const vary = String(res.getHeader("vary") ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  return (
    res.statusCode === 200 &&
    !res.destroyed &&
    !res.hasHeader("set-cookie") &&
    CACHEABLE_TYPE.test(String(res.getHeader("content-type") ?? "")) &&
    vary.every((h) => KNOWN_VARY.has(h))
  );
}
