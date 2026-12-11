import assert from "node:assert/strict";
import test from "node:test";
import { buildBrandMetaDescription } from "@/lib/metadata-copy";

test("brand meta mentions QC photos only with page QC evidence", () => {
  assert.match(buildBrandMetaDescription("Nike", 9, "watches", true), /watches\. QC photos, agent links/);
  assert.match(buildBrandMetaDescription("Rolex", 9, "watches", false), /watches\. Agent links/);
  assert.doesNotMatch(buildBrandMetaDescription("Rolex", 9, "watches", false), /QC/);
});
