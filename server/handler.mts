import type { IncomingMessage, ServerResponse } from "node:http";
import type { Gate } from "./gate.mts";
import { cacheKey, type PageCache } from "./page-cache.mts";

type Handle = (req: IncomingMessage, res: ServerResponse) => Promise<void>;

/**
 * Files and checks that cost next to nothing and must keep working while the site is busy. Crawlers
 * treat an unavailable robots.txt as "crawl nothing", and Render restarts the app if health checks fail.
 */
const ALWAYS_SERVED =
  /^\/(?:_next\/|media\/|(?:api\/health|robots\.txt|icon\.svg|apple-icon|manifest\.webmanifest|opengraph-image)$)/;

const BUSY_PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="refresh" content="5"><title>Busy · Tech Legends</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;background:#07070c;color:#e8e9f3;font:16px/1.6 system-ui,sans-serif}p{color:#9aa0b4;margin:0}</style></head><body><h1>Lots of visitors right now</h1><p>This page will try again in a few seconds.</p></body></html>`;

function sendBusy(req: IncomingMessage, res: ServerResponse) {
  const wantsPage = !req.headers.rsc && String(req.headers.accept ?? "").includes("text/html");
  res.writeHead(503, {
    "Content-Type": wantsPage ? "text/html; charset=utf-8" : "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "Retry-After": "5",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(wantsPage ? BUSY_PAGE : "Busy, please try again in a few seconds.");
}

/** Puts the page cache and the gate in front of Next.js. */
export function createHandler({ handle, gate, cache, onBusy }: { handle: Handle; gate: Gate; cache: PageCache; onBusy?: () => void }): Handle {
  return async (req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      try {
        await handle(req, res);
      } finally {
        // Next.js sets this when an action called revalidatePath, so actions that only read (such as
        // the notification bell checking for news) leave the cache alone.
        if (res.hasHeader("x-action-revalidated")) cache.clear();
      }
      return;
    }
    if (ALWAYS_SERVED.test((req.url ?? "/").split("?", 1)[0])) return handle(req, res);

    const key = cacheKey(req);
    if (key && cache.send(key, res)) return;

    const gone = new AbortController();
    res.once("close", () => gone.abort());
    const turn = await gate.enter(gone.signal);
    if (turn.refused) {
      if (turn.refused === "gone") return;
      onBusy?.();
      return sendBusy(req, res);
    }
    try {
      if (res.destroyed) return;
      if (key) {
        // Someone else may have had this page built while we waited.
        if (cache.send(key, res)) return;
        cache.record(key, req, res);
      }
      // The page is built once the last byte is handed over; sending it needs no turn.
      const { end } = res;
      res.end = ((...args: Parameters<typeof end>) => {
        turn.leave();
        return end.apply(res, args);
      }) as typeof end;
      await handle(req, res);
    } finally {
      turn.leave();
    }
  };
}
