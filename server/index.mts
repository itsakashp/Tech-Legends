/**
 * Production server (`npm start`): Next.js behind a page cache and a limit on how many pages are
 * built at once, so a burst of visitors slows the site down instead of using up its memory.
 * Development still uses `next dev`.
 */
import { createServer } from "node:http";
import { Gate } from "./gate.mts";
import { createHandler } from "./handler.mts";
import { PageCache } from "./page-cache.mts";

if (!process.env.NODE_ENV) Object.assign(process.env, { NODE_ENV: "production" });
const port = Number(process.env.PORT) || 3000;
// As `next start` does: server actions that redirect fetch the next page from this address.
process.env.__NEXT_PRIVATE_ORIGIN ??= `http://localhost:${port}`;

const MB = 1024 * 1024;
// Building pages is almost all CPU work. On a tenth of a CPU, one at a time serves twice as many
// visitors as four at a time, and health checks keep getting answered. Raise it on a larger instance.
const maxActive = Math.max(1, Math.floor(Number(process.env.MAX_PAGE_BUILDS)) || 1);
const gate = new Gate({ maxActive, maxQueue: 50, maxWaitMs: 15_000, maxHoldMs: 10_000 });
const cache = new PageCache({ maxBytes: 32 * MB, maxEntryBytes: MB, pageTtlMs: 60_000, imageTtlMs: 60 * 60_000 });

let turnedAway = 0;
setInterval(() => {
  if (turnedAway) console.warn(`Busy: turned away ${turnedAway} requests in the last minute (${gate.waiting} waiting).`);
  turnedAway = 0;
}, 60_000).unref();

const { default: next } = await import("next");
const app = next({ dev: false, port });
await app.prepare();
const handler = createHandler({ handle: app.getRequestHandler(), gate, cache, onBusy: () => turnedAway++ });

const server = createServer((req, res) => {
  handler(req, res).catch((err) => {
    console.error(`Failed to handle ${req.method} ${req.url?.split("?", 1)[0]}`, err);
    if (!res.headersSent) res.statusCode = 500;
    res.end();
  });
});
server.listen(port, () => console.log(`Ready on http://localhost:${port}`));

for (const [signal, code] of [["SIGTERM", 143], ["SIGINT", 130]] as const) {
  process.once(signal, () => {
    // Finish the pages being sent, then exit.
    server.close(async () => {
      await app.close();
      process.exit(code);
    });
    server.closeIdleConnections();
  });
}
