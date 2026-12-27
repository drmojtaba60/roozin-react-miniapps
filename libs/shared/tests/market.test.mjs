import test from "node:test";
import assert from "node:assert/strict";
import { parseRates, amount, instruments } from "../marketModel.ts";
const data = instruments.map(([symbol, , unit]) => ({
  symbol,
  unit,
  unit_size: 1,
  price: 100,
  currency: "IRT",
  timestamp: "2025-01-01T12:30:00Z",
}));
test("نرمال‌سازی نرخ ریال و تومان", () => {
  assert.equal(parseRates({ data })[0].price, 100);
  assert.equal(
    parseRates({ data: data.map((r) => ({ ...r, currency: "IRR" })) })[0].price,
    10,
  );
});
test("کنترل واحد نامعتبر، زمان و قیمت", () => {
  for (const bad of [
    { unit: "oz" },
    { currency: "USD" },
    { timestamp: "bad" },
    { price: 0 },
  ])
    assert.throws(() =>
      parseRates({ data: [{ ...data[0], ...bad }, ...data.slice(1)] }),
    );
});
test("مقدار فارسی و اعشار", () => {
  assert.equal(amount("۲٫۵"), 2.5);
  assert.equal(amount("-1"), null);
  assert.equal(amount(""), null);
});
