import assert from "node:assert/strict";
import test from "node:test";
import { getAgentById } from "../agents";
import { getTelegramAgentLandingPage } from "../telegram-agent-landing-pages";

const hasCrossSell = (slug: string) =>
  getTelegramAgentLandingPage(slug)!.sections.some((s) => s.heading === "Using LitBuy instead?");

test("LitBuy cross-sell shows only on agents without our affiliate code", () => {
  for (const agent of ["usfans", "oopbuy", "kakobuy", "gtbuy", "hipobuy"] as const) {
    assert.equal(getAgentById(agent).affiliateEnabled, false, agent);
    assert.ok(hasCrossSell(`telegram-${agent}`), agent);
  }
  assert.equal(getAgentById("boonbuy").affiliateEnabled, true);
  assert.equal(hasCrossSell("telegram-boonbuy"), false);
});

test("cross-sell links point to the converter and the LitBuy sign-up page", () => {
  const section = getTelegramAgentLandingPage("telegram-usfans")!.sections.find(
    (s) => s.heading === "Using LitBuy instead?"
  )!;
  assert.deepEqual(
    section.links?.map((l) => l.href),
    ["/guides/how-to-use-litbuy-agent-links", "/litbuy-coupons"]
  );
});

test("only /telegram-boonbuy gets the JOINUP sign-up CTA", () => {
  assert.match(
    getTelegramAgentLandingPage("telegram-boonbuy")!.signupUrl!,
    /boonbuy\.com\/register\?inviteCode=JOINUP$/
  );
  for (const slug of ["telegram-litbuy", "telegram-kakobuy", "telegram-usfans"]) {
    assert.equal(getTelegramAgentLandingPage(slug)!.signupUrl, undefined, slug);
  }
});
