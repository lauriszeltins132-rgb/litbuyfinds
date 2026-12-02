import assert from "node:assert/strict";
import test from "node:test";
import { eventToCommands } from "../analytics-durable";

const now = new Date("2026-12-02T10:00:00Z");
const TTL = String(400 * 24 * 60 * 60);

test("buy_click: total, daily event, product, brand, expiry", () => {
  const cmds = eventToCommands(
    { event: "buy_click", productId: "3786", productName: "Nike Tee", brand: "Nike", location: "card" },
    now
  );
  assert.deepEqual(cmds, [
    ["HINCRBY", "a:total", "buyClicks", "1"],
    ["HINCRBY", "a:d:2026-12-02:ev", "buy_click", "1"],
    ["HINCRBY", "a:d:2026-12-02:buy", "3786", "1"],
    ["HSETNX", "a:prod", "3786", "Nike Tee|Nike"],
    ["HINCRBY", "a:d:2026-12-02:brand", "Nike", "1"],
    ["EXPIRE", "a:d:2026-12-02:ev", TTL],
    ["EXPIRE", "a:d:2026-12-02:buy", TTL],
    ["EXPIRE", "a:d:2026-12-02:brand", TTL],
  ]);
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
