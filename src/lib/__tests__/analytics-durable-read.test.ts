import assert from "node:assert/strict";
import test from "node:test";
import { buildSummary, firstDayWithData, firstDayWithDetail, lastDays, summaryCommands } from "../analytics-durable-read";

test("last 7 UTC days, oldest first", () => {
  assert.deepEqual(lastDays(3, new Date("2026-12-04T10:00:00Z")), ["2026-12-02", "2026-12-03", "2026-12-04"]);
});

test("builds day rows, top products and placements; labels incomplete days; drops test placements", () => {
  const days = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"];
  assert.equal(summaryCommands(days).length, days.length * 9);
  const empty = [null, null, null, null, null, 0, null, null, null];
  const results = [
    ...empty,
    ["page_view", "10", "buy_click", "2"], ["3786", "2"], [], ["litbuy_coupons_current", "1", "redis_check", "1"], ["litbuy_coupons_current", "4", "qa · mobile · /litbuy-coupons", "1"], 3, ["buy:product_page", "2"], ["3786", "1"], [],
    ["buy_click", "1", "qc_click", "1", "coupon_mid_signup_click", "2", "coupon_hero_signup_click", "1", "register_click", "5"], ["3786", "1"], ["1335", "1"], ["header", "2"], ["header", "8"], 7, ["buy:agent_modal", "1", "qc:product_page", "1"], [], ["1335", "1"],
    ["page_view", "4"], [], [], [], [], 1, [], [], [],
  ];
  assert.equal(firstDayWithData(days, results), "2026-12-02");
  assert.equal(firstDayWithDetail(days, results), "2026-12-02");
  const s = buildSummary(days, results, { "3786": "Nudes Sweatpants|", "1335": null }, "2026-12-04", "2026-12-02", "2026-12-02");
  assert.equal(s.trackingSince, "2026-12-02");
  assert.deepEqual(s.days.map((d) => d.status), ["no-data", "partial-start", "complete", "today"]);
  assert.deepEqual(s.days[2], { date: "2026-12-03", status: "complete", pageViews: 0, buyClicks: 1, qcClicks: 1, registerClicks: 5, couponClicks: 3, sessions: 7, clickDetail: "complete", buyFirst: 0, qcFirst: 1, events: { buy_click: 1, qc_click: 1, coupon_mid_signup_click: 2, coupon_hero_signup_click: 1, register_click: 5 } });
  assert.deepEqual(s.topProducts.map((p) => [p.id, p.name, p.buyClicks, p.qcClicks]), [["3786", "Nudes Sweatpants", 3, 0], ["1335", "1335", 0, 1]]);
  assert.deepEqual(s.topProducts.map((p) => [p.id, p.buyFirst, p.qcFirst]), [["3786", 1, 0], ["1335", 0, 1]]);
  assert.deepEqual(s.clickLocations, [
    { location: "product_page", buy: 2, qc: 1 },
    { location: "agent_modal", buy: 1, qc: 0 },
  ]);
  assert.deepEqual(s.placements.map((p) => p.location), ["header", "litbuy_coupons_current"]);
  assert.equal(s.placements.find((p) => p.location === "header")?.ctr, 25);
});

test("before activation every past day is untracked; activation day is partial", () => {
  const days = ["2026-12-03", "2026-12-04", "2026-12-05"];
  const none = days.flatMap(() => [null, null, null, null, null, 0, null, null, null]);
  assert.equal(firstDayWithData(days, none), null);
  const before = buildSummary(days, none, {}, "2026-12-05", null);
  assert.equal(before.trackingSince, null);
  assert.deepEqual(before.days.map((d) => d.status), ["no-data", "no-data", "no-data"]);
  const after = buildSummary(days, none, {}, "2026-12-05", "2026-12-04");
  assert.deepEqual(after.days.map((d) => d.status), ["no-data", "partial-start", "today"]);
  const sameDay = buildSummary(days, none, {}, "2026-12-05", "2026-12-05");
  assert.deepEqual(sameDay.days.map((d) => d.status), ["no-data", "no-data", "today"]);
});

test("days before click detail (T1/T2) read as not tracked, not as zero; history stays readable", () => {
  const days = ["2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09"];
  // 12-06 and 12-07: old data shape (raw buys only). 12-08: first day with locations. 12-09: a quiet tracked day.
  const results = [
    ["buy_click", "5"], ["980", "5"], [], [], [], 4, null, null, null,
    ["buy_click", "3"], ["980", "3"], [], [], [], 2, null, null, null,
    ["buy_click", "2"], ["980", "2"], [], [], [], 1, ["buy:product_page", "1", "buy:product_sticky", "1"], ["980", "1"], [],
    ["page_view", "9"], [], [], [], [], 0, [], [], [],
  ];
  assert.equal(firstDayWithDetail(days, results), "2026-12-08");
  const s = buildSummary(days, results, { "980": "Jordan 4|Jordan" }, "2026-12-09", "2026-12-06", "2026-12-08");
  assert.equal(s.clickDetailSince, "2026-12-08");
  assert.deepEqual(s.days.map((d) => [d.buyClicks, d.clickDetail, d.buyFirst]), [
    [5, "no-data", null],
    [3, "no-data", null],
    [2, "partial-start", 1],
    [0, "today", 0],
  ]);
  // Raw history is intact; first taps and locations cover tracked days only.
  assert.deepEqual(s.topProducts.map((p) => [p.id, p.buyClicks, p.buyFirst]), [["980", 10, 1]]);
  assert.deepEqual(s.clickLocations, [
    { location: "product_page", buy: 1, qc: 0 },
    { location: "product_sticky", buy: 1, qc: 0 },
  ]);
  const before = buildSummary(days, results, {}, "2026-12-09", "2026-12-06", null);
  assert.equal(before.clickDetailSince, null);
  assert.ok(before.days.every((d) => d.buyFirst === null));
  assert.deepEqual(before.clickLocations, []);
});
