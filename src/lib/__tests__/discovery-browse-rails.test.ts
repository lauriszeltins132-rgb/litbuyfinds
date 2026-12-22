import { test } from "node:test";
import assert from "node:assert/strict";
import { getDiscoveryBrowseRails } from "@/lib/discovery-page-utils";

test("topic pages get only category rails; frozen pages keep the site-wide Latest/Daily rails", () => {
  const topic = getDiscoveryBrowseRails({
    slug: "best-litbuy-hoodies",
    path: "/best-litbuy-hoodies",
    primaryProducts: [],
    categories: ["hoodies-and-pants"],
  }).map((rail) => rail.id);
  assert.ok(!topic.includes("latest") && !topic.includes("trending"), topic.join());

  const frozen = getDiscoveryBrowseRails({
    slug: "litbuy-finds",
    path: "/litbuy-finds",
    primaryProducts: [],
  }).map((rail) => rail.id);
  assert.deepEqual(frozen, ["latest", "trending"]);
});
