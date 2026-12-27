import test from "node:test";
import assert from "node:assert/strict";
import {
  reduce,
  schema,
  seed,
  total,
} from "../../libs/enterprise/data/model.ts";
import { readFileSync, existsSync, readdirSync } from "node:fs";
test("customer checkout, approval and dispatch preserve invoice", () => {
  const base = seed();
  const data = reduce(base, { type: "quantity", delta: 2, product: 0 });
  const checkout = reduce(data, { type: "checkout", zone: "ونک" });
  assert.equal(checkout.basket.length, 0);
  const order = checkout.orders[0];
  assert.equal(total(order.lines), 6960000);
  let next = checkout;
  for (const [panel, stage] of [
    ["admin", 1],
    ["pwa", 2],
    ["pwa", 3],
  ])
    next = reduce(next, { type: "transition", id: order.id, stage, panel });
  assert.equal(next.orders[0].stage, 3);
  assert.equal(order.stage, 0);
  assert.deepEqual(schema.parse(next), next);
});
test("invalid panel transitions and repeat submissions fail", () => {
  const data = seed();
  for (const [panel, stage] of [
    ["pwa", 1],
    ["customer", 1],
    ["admin", 3],
  ])
    assert.throws(() =>
      reduce(data, { type: "transition", id: "6105", panel, stage }),
    );
  assert.throws(() => reduce(data, { type: "checkout", zone: "test" }));
  assert.throws(() =>
    reduce(data, { type: "quantity", product: 1, delta: 100 }),
  );
  const cancelled = reduce(data, {
    type: "transition",
    id: "6105",
    panel: "customer",
    stage: 4,
  });
  assert.throws(() =>
    reduce(cancelled, {
      type: "transition",
      id: "6105",
      panel: "admin",
      stage: 1,
    }),
  );
  assert.equal(schema.safeParse({ ...data, version: 2 }).success, false);
});
test("panels do not import siblings or planner", () => {
  for (const dir of [
    "apps/admin",
    "apps/customer",
    "apps/pwa",
    ...["operations", "catalog", "field", "profile"].map(
      (f) => "libs/enterprise/features/" + f,
    ),
    "libs/enterprise/data",
    "libs/enterprise/shell",
  ]) {
    for (const name of readdirSync(dir).filter((n) => /\.tsx?$/.test(n))) {
      const code = readFileSync(dir + "/" + name, "utf8");
      for (const [, path] of code.matchAll(/from\s+["']([^"']+)["']/g)) {
        if (!path.startsWith(".")) continue;
        if (dir.startsWith("apps/"))
          assert.equal(
            path,
            "../../libs/enterprise/features/" +
              { admin: "operations", customer: "catalog", pwa: "field" }[
                dir.slice(5)
              ],
          );
        else if (dir.includes("/features/"))
          assert.match(path, /^\.\.\/\.\.\/(shell|data|ui)(\/|$)/);
        else if (dir.endsWith("/data")) assert.ok(path.startsWith("./"));
        else assert.ok(path.startsWith("../data/"));
      }
    }
  }
});
test("production PWA caches shell, manifest, icons and all emitted assets", () => {
  const root = "dist/enterprise/pwa/";
  const code = readFileSync(root + "sw.js", "utf8");
  const files = JSON.parse(code.match(/const files = (\[.*\]);/)[1]);
  for (const path of [
    "index.html",
    "manifest.webmanifest",
    "icon-192.png",
    "icon-512.png",
    ...readdirSync(root + "assets").map((f) => "assets/" + f),
  ])
    assert.ok(files.includes("/pwa/" + path), path);
  for (const f of files)
    assert.ok(f.startsWith("/pwa/") && existsSync("dist/enterprise" + f), f);
});
