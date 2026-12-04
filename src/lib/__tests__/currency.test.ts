import assert from "node:assert/strict";
import test from "node:test";
import { formatPrice, initialCurrency } from "../currency";

test("CNY display matches the spreadsheet's ¥ price (sheet $ = ¥ ÷ 7)", () => {
  assert.equal(formatPrice(20, "CNY"), "≈¥140.00");
  assert.equal(formatPrice(9.29, "CNY"), "≈¥65.03");
});

test("USD is exact, converted prices are marked approximate", () => {
  assert.equal(formatPrice(20, "USD"), "$20.00");
  assert.equal(formatPrice(20, "EUR"), "≈€17.80");
  assert.equal(formatPrice(null, "EUR"), "—");
});

test("default currency: eurozone time zones get EUR, everyone else USD", () => {
  for (const tz of ["Europe/Berlin", "Europe/Paris", "Europe/Sofia", "Atlantic/Canary", "Europe/Dublin"]) {
    assert.deepEqual(initialCurrency(null, tz), { currency: "EUR", chosen: false }, tz);
  }
  for (const tz of ["Europe/London", "Europe/Zurich", "Europe/Warsaw", "America/New_York", "Asia/Shanghai", undefined]) {
    assert.deepEqual(initialCurrency(null, tz), { currency: "USD", chosen: false }, String(tz));
  }
});

test("a manual choice always wins; old auto-saved USD does not", () => {
  // Chosen explicitly (new format)
  assert.deepEqual(initialCurrency({ currency: "USD", currencyChosen: true }, "Europe/Berlin"), { currency: "USD", chosen: true });
  // Old format: non-USD could only have been picked by hand
  assert.deepEqual(initialCurrency({ currency: "CNY" }, "Europe/Berlin"), { currency: "CNY", chosen: true });
  assert.deepEqual(initialCurrency({ currency: "EUR" }, "America/New_York"), { currency: "EUR", chosen: true });
  // Old format: USD was saved for everyone by default, so the time zone decides
  assert.deepEqual(initialCurrency({ currency: "USD" }, "Europe/Berlin"), { currency: "EUR", chosen: false });
  assert.deepEqual(initialCurrency({ currency: "USD" }, "America/New_York"), { currency: "USD", chosen: false });
});
