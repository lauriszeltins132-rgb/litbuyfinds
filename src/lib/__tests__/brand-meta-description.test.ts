import assert from "node:assert/strict";
import test from "node:test";
import { buildBrandMetaDescription, buildBrandMetaTitle } from "@/lib/metadata-copy";

test("brand meta mentions QC photos only with page QC evidence", () => {
  assert.match(buildBrandMetaDescription("Nike", 9, "watches", true), /watches\. QC photos, agent links/);
  assert.match(buildBrandMetaDescription("Rolex", 9, "watches", false), /watches\. Agent links/);
  assert.doesNotMatch(buildBrandMetaDescription("Rolex", 9, "watches", false), /QC/);
});

test("premium brand titles name LitBuy and fit without truncation", () => {
  assert.equal(buildBrandMetaTitle("Nike", "nike"), "Nike Rep Finds on LitBuy | QC Photos, Spreadsheet");
  assert.equal(buildBrandMetaTitle("Chrome Hearts", "chrome-hearts"), "Chrome Hearts Rep Finds on LitBuy | QC Photos, Spreadsheet");
  assert.equal(buildBrandMetaTitle("Louis Vuitton", "louis-vuitton", false), "Louis Vuitton Rep Finds on LitBuy | Spreadsheet");
});
