import test from "node:test";
import assert from "node:assert/strict";
import {
  mapInventory,
  branch,
  trail,
} from "../../libs/enterprise/data/inventory.ts";
import {
  checkBasket,
  seed,
  reduce,
  total,
  schema,
  salesByProduct,
} from "../../libs/enterprise/data/model.ts";
const categories = [null, 1, 2, null].map((parent, i) => ({
  parent,
  id: i + 1,
  name: String(i),
  active: true,
}));
const offer = { id: 110, title: "Lamp", price: 125, stock: 2 };
test("nested categories include descendants and exclude siblings", () => {
  assert.deepEqual([...branch(categories, 1)], [1, 2, 3]);
  assert.deepEqual(
    trail(categories, 3).map((c) => c.id),
    [1, 2, 3],
  );
  assert.throws(() => trail([{ ...categories[0], parent: 1 }], 1));
});
test("invalid or hidden categories cannot enter public catalog", () => {
  const data = { version: 1, categories, products: [] };
  assert.deepEqual(mapInventory(data), data);
  assert.throws(() =>
    mapInventory({
      ...data,
      categories: [{ ...categories[0], active: false }],
    }),
  );
  assert.throws(() => mapInventory({ ...data, categories: [categories[2]] }));
});
test("dynamic items preserve price and name across checkout and reports", () => {
  const cart = reduce(seed(), {
    type: "quantity",
    product: 110,
    delta: 2,
    offer,
  });
  assert.equal(checkBasket(cart.basket, [offer]), true);
  assert.throws(() =>
    reduce(cart, { type: "quantity", product: 110, delta: 1, offer }),
  );
  assert.throws(() =>
    reduce(cart, {
      type: "checkout",
      zone: "x",
      offers: [{ ...offer, price: 200 }],
    }),
  );
  assert.throws(() =>
    reduce(cart, { type: "checkout", zone: "x", offers: [] }),
  );
  const saved = schema.parse(
    reduce(cart, { type: "checkout", zone: "x", offers: [offer] }),
  );
  const order = saved.orders[0];
  assert.equal(total(order.lines), 250);
  assert.deepEqual(salesByProduct([{ ...order, stage: 3 }]), [
    [110, { title: "Lamp", qty: 2, amount: 250 }],
  ]);
  assert.equal(total(saved.orders[1].lines), 3480000);
});
