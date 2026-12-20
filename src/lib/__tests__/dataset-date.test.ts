import assert from "node:assert/strict";
import test from "node:test";
import { formatDatasetDate } from "@/lib/catalog-meta";

test("the catalog's update date is shown as a fixed calendar date, not a build-time 'N hours ago'", () => {
  assert.equal(formatDatasetDate(new Date("2026-12-01T20:43:47.370Z")), "Dec 1, 2026");
});
