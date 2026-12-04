import assert from "node:assert/strict";
import http from "node:http";
import test from "node:test";
import { LIMITS, classifyResponse, decideManifest, probeAll } from "../lib/dead-image-guard.mjs";

// A fake image CDN. `mode` switches behaviour for every request: healthy, throttled, html-captcha, error, hang.
function startCdn() {
  const state = { mode: "healthy", gone: new Set(), hits: 0 };
  const server = http.createServer((req, res) => {
    state.hits++;
    const name = req.url.slice(1);
    if (state.mode === "hang") return; // never answers → client timeout
    if (state.mode === "throttled") return res.writeHead(429).end();
    if (state.mode === "error") return res.writeHead(503).end();
    if (state.mode === "html-captcha") return res.writeHead(200, { "content-type": "text/html" }).end("<html>slide to verify</html>");
    if (state.gone.has(name)) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": "image/jpeg" }).end(Buffer.alloc(16));
  });
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve({ state, server, base: `http://127.0.0.1:${server.address().port}` }))
  );
}

const fast = { timeoutMs: 300, retryDelayMs: 10, concurrency: 8, retryConcurrency: 4 };
const urlsFor = (base, n) => Array.from({ length: n }, (_, i) => `${base}/img${i}.jpg`);

test("classifyResponse: only 404/410 confirm a dead image", () => {
  assert.equal(classifyResponse(200, "image/jpeg"), "ok");
  assert.equal(classifyResponse(206, "image/webp"), "ok");
  assert.equal(classifyResponse(404, ""), "dead");
  assert.equal(classifyResponse(410, "text/html"), "dead");
  for (const status of [403, 408, 420, 429, 500, 502, 503]) assert.equal(classifyResponse(status, ""), "unknown");
  assert.equal(classifyResponse(200, "text/html"), "unknown");
});

test("genuinely broken images are removed; healthy ones stay; previous deaths that now load come back", async () => {
  const cdn = await startCdn();
  try {
    const urls = urlsFor(cdn.base, 300);
    cdn.state.gone = new Set(["img3.jpg", "img7.jpg", "img11.jpg"]);
    const results = await probeAll(urls, fast);
    const previous = [`${cdn.base}/img3.jpg`, `${cdn.base}/img50.jpg`]; // img50 was dead, now loads again
    const d = decideManifest(urls, results, previous);
    assert.equal(d.status, "applied");
    assert.deepEqual(d.urls, [`${cdn.base}/img3.jpg`, `${cdn.base}/img7.jpg`, `${cdn.base}/img11.jpg`]);
    assert.equal(d.stats.newlyDead, 2);
    assert.equal(d.failBuild, false);
  } finally {
    cdn.server.close();
  }
});

for (const mode of ["throttled", "error", "html-captcha"]) {
  test(`${mode} CDN: nothing is marked dead, previous manifest kept`, async () => {
    const cdn = await startCdn();
    try {
      cdn.state.mode = mode;
      const urls = urlsFor(cdn.base, 200);
      const previous = [`${cdn.base}/img9.jpg`];
      const d = decideManifest(urls, await probeAll(urls, fast), previous);
      assert.equal(d.status, "kept-previous");
      assert.deepEqual(d.urls, previous);
      assert.equal(d.stats.unknown, 200);
      assert.equal(d.failBuild, false);
      assert.equal(cdn.state.hits, 400, "every URL retried once");
    } finally {
      cdn.server.close();
    }
  });
}

test("hanging CDN (timeouts) and network outage keep the previous manifest", async () => {
  const cdn = await startCdn();
  try {
    cdn.state.mode = "hang";
    const urls = urlsFor(cdn.base, 40);
    const d = decideManifest(urls, await probeAll(urls, fast), [`${cdn.base}/img1.jpg`]);
    assert.equal(d.status, "kept-previous");
    assert.deepEqual(d.urls, [`${cdn.base}/img1.jpg`]);
  } finally {
    cdn.server.closeAllConnections();
    cdn.server.close();
  }
  // Nothing listening: connection refused for every URL.
  const urls = urlsFor("http://127.0.0.1:9", 40);
  const d = decideManifest(urls, await probeAll(urls, fast), []);
  assert.equal(d.status, "kept-previous");
  assert.deepEqual(d.urls, []);
});

test("partial throttling: unchecked URLs keep their last-known status, confirmed results apply", async () => {
  const urls = Array.from({ length: 1000 }, (_, i) => `https://cdn.test/${i}.jpg`);
  const results = new Map(urls.map((url, i) => [url, i < 50 ? "unknown" : i === 60 ? "dead" : "ok"]));
  const previous = ["https://cdn.test/1.jpg", "https://cdn.test/70.jpg", "https://cdn.test/gone-from-catalog.jpg"];
  const d = decideManifest(urls, results, previous);
  assert.equal(d.status, "applied"); // 5% unchecked is under the 10% limit
  // 1.jpg unchecked → stays dead; 70.jpg now loads → back; 60.jpg newly dead; removed product dropped.
  assert.deepEqual(d.urls, ["https://cdn.test/1.jpg", "https://cdn.test/60.jpg"]);
});

test("a mass of 404s in one run is not applied (host change, hotlink block)", () => {
  const urls = Array.from({ length: 3500 }, (_, i) => `https://cdn.test/${i}.jpg`);
  const results = new Map(urls.map((url, i) => [url, i < 400 ? "dead" : "ok"]));
  const d = decideManifest(urls, results, ["https://cdn.test/5.jpg"]);
  assert.equal(d.status, "kept-previous");
  assert.deepEqual(d.urls, ["https://cdn.test/5.jpg"]);
  assert.equal(d.candidateUrls.length, 400);
  assert.match(d.reasons[0], /399 newly dead/);
});

test("a poisoned previous manifest fails the build instead of publishing a reduced catalog", () => {
  const urls = Array.from({ length: 3500 }, (_, i) => `https://cdn.test/${i}.jpg`);
  const results = new Map(urls.map((url) => [url, "unknown"]));
  const poisoned = urls.slice(0, 2900); // e.g. committed by a throttled sync before this guard existed
  const d = decideManifest(urls, results, poisoned);
  assert.equal(d.status, "kept-previous");
  assert.equal(d.failBuild, true);
  assert.ok(LIMITS.maxFinalDeadRate * urls.length < d.urls.length);
});
