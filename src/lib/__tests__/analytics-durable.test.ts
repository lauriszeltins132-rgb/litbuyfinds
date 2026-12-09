import assert from "node:assert/strict";
import test from "node:test";
import { eventToCommands } from "../analytics-durable";

const now = new Date("2026-12-02T10:00:00Z");
const TTL = String(400 * 24 * 60 * 60);

test("buy_click: total, daily event, product, brand, location, expiry", () => {
  const cmds = eventToCommands(
    { event: "buy_click", productId: "3786", productName: "Nike Tee", brand: "Nike", location: "product_card" },
    now
  );
  assert.deepEqual(cmds, [
    ["HINCRBY", "a:total", "buyClicks", "1"],
    ["HINCRBY", "a:d:2026-12-02:ev", "buy_click", "1"],
    ["HINCRBY", "a:d:2026-12-02:buy", "3786", "1"],
    ["HSETNX", "a:prod", "3786", "Nike Tee|Nike"],
    ["HINCRBY", "a:d:2026-12-02:brand", "Nike", "1"],
    ["HINCRBY", "a:d:2026-12-02:loc", "buy:product_card", "1"],
    ["EXPIRE", "a:d:2026-12-02:ev", TTL],
    ["EXPIRE", "a:d:2026-12-02:buy", TTL],
    ["EXPIRE", "a:d:2026-12-02:brand", TTL],
    ["EXPIRE", "a:d:2026-12-02:loc", TTL],
  ]);
});

test("first QC tap in a session is also counted in the de-duplicated hash; repeats are not", () => {
  const first = eventToCommands({ event: "qc_click", productId: "980", location: "product_page", first: true }, now);
  assert.deepEqual(first.filter((c) => c[0] === "HINCRBY").slice(1), [
    ["HINCRBY", "a:d:2026-12-02:ev", "qc_click", "1"],
    ["HINCRBY", "a:d:2026-12-02:qc", "980", "1"],
    ["HINCRBY", "a:d:2026-12-02:loc", "qc:product_page", "1"],
    ["HINCRBY", "a:d:2026-12-02:qc1", "980", "1"],
  ]);
  const repeat = eventToCommands({ event: "qc_click", productId: "980", location: "product_page" }, now);
  assert.ok(!repeat.some((c) => c[1] === "a:d:2026-12-02:qc1"));
});

test("coupon click: same placement key as the in-memory store, plus unique session", () => {
  const cmds = eventToCommands(
    { event: "coupon_mid_signup_click", location: "coupon_mid", variant: "mobile", href: "/litbuy-coupons", sessionId: "s1" },
    now
  );
  assert.deepEqual(cmds.slice(0, 3), [
    ["HINCRBY", "a:d:2026-12-02:ev", "coupon_mid_signup_click", "1"],
    ["HINCRBY", "a:d:2026-12-02:place:clicks", "coupon_mid · mobile · /litbuy-coupons", "1"],
    ["PFADD", "a:d:2026-12-02:sid", "s1"],
  ]);
  assert.equal(cmds.filter((c) => c[0] === "EXPIRE").length, 3);
});

test("events without totals or placements only bump the daily event count", () => {
  assert.deepEqual(eventToCommands({ event: "search_submit" }, now), [
    ["HINCRBY", "a:d:2026-12-02:ev", "search_submit", "1"],
    ["EXPIRE", "a:d:2026-12-02:ev", TTL],
  ]);
});

test("unknown or missing click locations collapse into one bounded 'other' field", () => {
  const loc = (location?: string) =>
    eventToCommands({ event: "buy_click", productId: "980", location }, now).find((c) => c[1] === "a:d:2026-12-02:loc");
  assert.deepEqual(loc("product_sticky"), ["HINCRBY", "a:d:2026-12-02:loc", "buy:product_sticky", "1"]);
  assert.deepEqual(loc("x".repeat(80)), ["HINCRBY", "a:d:2026-12-02:loc", "buy:other", "1"]);
  assert.deepEqual(loc("product_page:evil"), ["HINCRBY", "a:d:2026-12-02:loc", "buy:other", "1"]);
  assert.deepEqual(loc(undefined), ["HINCRBY", "a:d:2026-12-02:loc", "buy:other", "1"]);
});

test("country (server-side header) is counted per event; invalid or missing values are dropped", () => {
  const de = eventToCommands({ event: "coupon_code_copy", location: "de_gutscheine_code_copy", country: "DE" }, now);
  assert.ok(de.some((c) => c[0] === "HINCRBY" && c[1] === "a:d:2026-12-02:country" && c[2] === "coupon_code_copy:DE"));
  assert.ok(de.some((c) => c[0] === "EXPIRE" && c[1] === "a:d:2026-12-02:country"));
  for (const country of [undefined, "", "XX1", "de", "DEU", "D E"]) {
    const cmds = eventToCommands({ event: "page_view", country }, now);
    assert.ok(!cmds.some((c) => c[1] === "a:d:2026-12-02:country"), String(country));
  }
});
