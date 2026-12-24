import test from "node:test";
import assert from "node:assert/strict";
import { salePrice } from "../pricing.ts";
test("قیمت عادی، تخفیف و کنترل بازه", () => {
  assert.equal(salePrice(120000), 120000);
  assert.equal(salePrice(250000, 20), 200000);
  assert.equal(salePrice(999, 100), 0);
  assert.throws(() => salePrice(100, 110));
});
