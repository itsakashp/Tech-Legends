import { createServer, request, type IncomingHttpHeaders, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Gate, type GateOptions } from "../server/gate.mts";
import { createHandler } from "../server/handler.mts";
import { PageCache } from "../server/page-cache.mts";

const CHROME = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const TWITTERBOT = "Twitterbot/1.0";
const SESSION = "tl_session=abc";
const VARY = "rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept-Encoding";

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const never = () => new AbortController().signal;

describe("Gate", () => {
  const gate = (options: Partial<GateOptions> = {}) =>
    new Gate({ maxActive: 1, maxQueue: 2, maxWaitMs: 1000, maxHoldMs: 1000, ...options });

  it("lets requests in one at a time, in order", async () => {
    const g = gate();
    const first = await g.enter(never());
    const order: string[] = [];
    const second = g.enter(never()).then((t) => (order.push("second"), t));
    const third = g.enter(never()).then((t) => (order.push("third"), t));
    await tick(5);
    expect([g.active, g.waiting, order]).toEqual([1, 2, []]);
    first.leave!();
    first.leave!(); // leaving twice must not let two people in
    (await second).leave!();
    await third;
    expect([g.active, g.waiting, order]).toEqual([1, 0, ["second", "third"]]);
  });

  it("turns requests away when the queue is full", async () => {
    const g = gate({ maxQueue: 0 });
    await g.enter(never());
    expect(await g.enter(never())).toEqual({ refused: "full" });
  });

  it("turns requests away after waiting too long, and drops visitors who leave", async () => {
    const g = gate({ maxWaitMs: 15 });
    await g.enter(never());
    const left = new AbortController();
    const waiting = [g.enter(never()), g.enter(left.signal)];
    left.abort();
    expect(await waiting[1]).toEqual({ refused: "gone" });
    expect(await waiting[0]).toEqual({ refused: "timeout" });
    expect(g.waiting).toBe(0);
  });

  it("ends a turn that is held too long", async () => {
    const g = gate({ maxHoldMs: 10 });
    await g.enter(never());
    expect((await g.enter(never())).refused).toBeUndefined();
  });
});

describe("production handler", () => {
  let server: Server;
  let cache: PageCache;
  let gate: Gate;
  /** Stands in for Next.js. */
  let build: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>;
  let built: string[];

  function start(gateOptions: Partial<GateOptions> = {}, maxBytes = 1_000_000) {
    built = [];
    gate = new Gate({ maxActive: 4, maxQueue: 100, maxWaitMs: 1000, maxHoldMs: 1000, ...gateOptions });
    cache = new PageCache({ maxBytes, maxEntryBytes: 100_000, pageTtlMs: 60_000, imageTtlMs: 3_600_000 });
    const handler = createHandler({
      gate,
      cache,
      handle: async (req, res) => {
        built.push(`${req.method} ${req.url}`);
        await build(req, res);
      },
    });
    server = createServer((req, res) => void handler(req, res));
    return new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  }

  type Reply = { status: number; headers: IncomingHttpHeaders; body: string };
  function open(path: string, headers: Record<string, string> = {}, method = "GET") {
    const req = request({ host: "127.0.0.1", port: (server.address() as AddressInfo).port, path, method, headers: { "user-agent": CHROME, ...headers }, agent: false });
    const reply = new Promise<Reply>((resolve, reject) => {
      req.on("error", reject);
      req.on("response", (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => resolve({ status: res.statusCode!, headers: res.headers, body: Buffer.concat(chunks).toString() }));
      });
    });
    req.end();
    return { req, reply };
  }
  const get = (path: string, headers?: Record<string, string>, method?: string) => open(path, headers, method).reply;

  beforeEach(async () => {
    build = (req, res) => {
      res.setHeader("content-type", "text/html; charset=utf-8");
      res.setHeader("vary", VARY);
      res.write("<h1>");
      res.end(`${req.url}</h1>`);
    };
    await start();
  });
  afterEach(() => {
    vi.useRealTimers();
    server.closeAllConnections();
    server.close();
  });

  it("builds a page once for signed-out visitors and replays it exactly", async () => {
    const first = await get("/legends/ada-lovelace");
    const second = await get("/legends/ada-lovelace");
    expect(built).toHaveLength(1);
    expect(second.body).toBe("<h1>/legends/ada-lovelace</h1>");
    expect(second.body).toBe(first.body);
    expect(second.headers["content-type"]).toBe("text/html; charset=utf-8");
    expect([first.headers["x-page-cache"], second.headers["x-page-cache"]]).toEqual([undefined, "hit"]);
  });

  it("never shares pages with or from signed-in people", async () => {
    build = (req, res) => {
      res.setHeader("content-type", "text/html");
      res.end(req.headers.cookie ? "secret" : "public");
    };
    expect((await get("/", { cookie: SESSION })).body).toBe("secret");
    expect((await get("/")).body).toBe("public");
    expect((await get("/", { cookie: SESSION })).body).toBe("secret");
    expect((await get("/", { cookie: "__cf_bm=1; anything=else" })).body).toBe("secret");
    expect(built).toHaveLength(4);
  });

  it("ignores Cloudflare's own cookies", async () => {
    await get("/");
    expect((await get("/", { cookie: "__cf_bm=1; cf_clearance=2" })).headers["x-page-cache"]).toBe("hit");
  });

  it.each(["/login", "/settings", "/admin/import", "/reset-password/token", "/auth/github", "/api/search", "/legends/new", "/legends/ada-lovelace/edit", "/legends/ada-lovelace/suggest"])(
    "doesn't cache %s",
    async (path) => {
      await get(path);
      await get(path);
      expect(built).toHaveLength(2);
    },
  );

  it("keeps browsers, Googlebot and link preview bots apart", async () => {
    for (const agent of [CHROME, GOOGLEBOT, TWITTERBOT]) await get("/", { "user-agent": agent });
    expect(built).toHaveLength(3);
    for (const agent of [CHROME, GOOGLEBOT, TWITTERBOT]) await get("/", { "user-agent": agent });
    expect(built).toHaveLength(3);
  });

  it("keeps full pages, navigations, prefetches and encodings apart", async () => {
    const variants: Record<string, string>[] = [{}, { rsc: "1" }, { rsc: "1", "next-router-prefetch": "1" }, { "accept-encoding": "gzip, br" }];
    for (const headers of variants) await get("/timeline", headers);
    expect(built).toHaveLength(4);
  });

  it("doesn't keep errors, cookies, unknown variations or oversized pages", async () => {
    const cases: ((res: ServerResponse) => void)[] = [
      (res) => void (res.statusCode = 404),
      (res) => res.setHeader("set-cookie", "a=b"),
      (res) => res.setHeader("vary", "accept-language"),
      (res) => res.setHeader("content-type", "application/json"),
      (res) => res.write("x".repeat(100_001)),
    ];
    for (const [i, change] of cases.entries()) {
      build = (_req, res) => {
        res.setHeader("content-type", "text/html");
        change(res);
        res.end("x");
      };
      await get(`/legends/${i}`);
    }
    expect(cache.size).toBe(0);
  });

  it("forgets pages when an action changes them, even mid-build, but not when it only reads", async () => {
    await get("/legends");
    await get("/legends", { cookie: SESSION }, "POST");
    expect(cache.size).toBe(1);

    const finish: (() => void)[] = [];
    const normal = build;
    build = (req, res) => (req.method === "POST" ? void res.setHeader("x-action-revalidated", "1").end() : new Promise<void>((r) => finish.push(r)).then(() => normal(req, res)));
    const slow = get("/timeline");
    await tick();
    await get("/legends", { cookie: SESSION }, "POST");
    finish[0]();
    await slow;
    expect(cache.size).toBe(0);
  });

  it("rebuilds pages after a minute", async () => {
    await get("/");
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 61_000 });
    await get("/");
    expect(built).toHaveLength(2);
  });

  it("drops the least recently used pages when full", async () => {
    server.close();
    await start({}, 4_000); // room for three small pages
    for (const p of ["/legends/a", "/legends/b", "/legends/a", "/legends/c", "/legends/d"]) await get(p);
    expect(cache.bytes).toBeLessThanOrEqual(4_000);
    built = [];
    await get("/legends/d");
    await get("/legends/b");
    expect(built).toEqual(["GET /legends/b"]);
  });

  it("builds a popular page once when many people ask at the same moment", async () => {
    server.close();
    await start({ maxActive: 1 });
    const normal = build;
    build = async (req, res) => (await tick(), normal(req, res));
    const replies = await Promise.all(Array.from({ length: 10 }, () => get("/")));
    expect(replies.every((r) => r.status === 200 && r.body === "<h1>/</h1>")).toBe(true);
    expect(built).toHaveLength(1);
  });

  it("limits how many pages are built at once and never builds for visitors who left", async () => {
    server.close();
    await start({ maxActive: 2 });
    let running = 0;
    let peak = 0;
    const normal = build;
    build = async (req, res) => {
      peak = Math.max(peak, ++running);
      await tick(40);
      running--;
      normal(req, res);
    };
    const visits = Array.from({ length: 12 }, (_, i) => open(`/legends/person-${i}`));
    const outcomes = visits.map((v) => v.reply.then(() => "ok", () => "left"));
    await tick();
    for (const v of visits.slice(4)) v.req.destroy();
    expect((await Promise.all(outcomes)).filter((o) => o === "ok")).toHaveLength(4);
    await tick(60);
    expect(peak).toBe(2);
    expect(built).toHaveLength(4);
    expect([gate.active, gate.waiting]).toEqual([0, 0]);
  });

  it("holds the turn until an abandoned page has really finished", async () => {
    server.close();
    await start({ maxActive: 1 });
    let finish = () => {};
    build = () => new Promise<void>((r) => (finish = r));
    const visit = open("/legends/a");
    visit.reply.catch(() => {});
    await tick();
    visit.req.destroy();
    await tick();
    expect(gate.active).toBe(1);
    finish();
    await tick();
    expect(gate.active).toBe(0);
  });

  it("says it's busy instead of piling up, but keeps vital files available", async () => {
    server.close();
    await start({ maxActive: 1, maxQueue: 0 });
    const normal = build;
    build = async (req, res) => {
      if (req.url === "/slow") await tick(100);
      await normal(req, res);
    };
    const slow = get("/slow");
    await tick();
    const busy = await get("/timeline", { accept: "text/html" });
    expect([busy.status, busy.headers["retry-after"]]).toEqual([503, "5"]);
    expect(busy.body).toContain("try again");
    expect((await get("/timeline", { rsc: "1", accept: "*/*" })).headers["content-type"]).toContain("text/plain");
    for (const path of ["/api/health", "/robots.txt", "/_next/static/a.js"]) expect((await get(path)).status).toBe(200);
    expect((await get("/legends", { cookie: SESSION }, "POST")).status).toBe(200);
    expect((await slow).status).toBe(200);
  });
});
