import assert from "node:assert/strict";
import test from "node:test";
import { formatPrice } from "../currency";

test("CNY display matches the spreadsheet's ¥ price (sheet $ = ¥ ÷ 7)", () => {
  assert.equal(formatPrice(20, "CNY"), "¥140.00");
  assert.equal(formatPrice(9.29, "CNY"), "¥65.03");
  assert.equal(formatPrice(20, "USD"), "$20.00");
});
