import assert from "node:assert/strict";
import test from "node:test";
import { latestSyncIso } from "../lib/dataset-sync-time.mjs";

test("catalog sync time is the newest real spreadsheet sync, never the build time", () => {
  const log = {
    runs: [
      { timestamp: "2026-12-05T10:00:00.000Z", dryRun: true },
      { timestamp: "2026-12-01T20:43:47.370Z", dryRun: false },
      { timestamp: "2026-08-10T09:18:53.939Z", dryRun: false },
    ],
  };
  assert.equal(latestSyncIso(log), "2026-12-01T20:43:47.370Z");
  assert.equal(latestSyncIso({ runs: [] }), null);
  assert.equal(latestSyncIso(null), null);
});
