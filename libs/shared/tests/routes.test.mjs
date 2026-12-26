import test from "node:test";
import assert from "node:assert/strict";
import { hrefFor, resolveRoute, routeNames } from "../routes.ts";

test("تمام لینک‌های منتشرشده با مسیر قبلی کار می‌کنند", () => {
  const expected = [
    "dashboard",
    "calendar",
    "tasks",
    "notes",
    "habits",
    "expenses",
    "karbon",
    "team",
    "ui",
  ];
  for (const name of expected) {
    assert.ok(routeNames.includes(name));
    assert.equal(hrefFor(name), "#/" + name);
    assert.equal(resolveRoute("#/" + name), name);
  }
});
test("لینک مستقیم GitHub Pages با پارامتر نسخه و اسلش پایانی", () => {
  const url = new URL(
    "https://example.org/roozin-react-miniapps/?v=8038e86#/ui/?demo=modal",
  );
  assert.equal(resolveRoute(url.hash), "ui");
  assert.equal(resolveRoute("#/team/"), "team");
  assert.equal(resolveRoute("#/tasks?next=#/notes"), "tasks");
});
test("ریشه و نشانی نامعتبر به داشبورد می‌رسند", () => {
  for (const hash of [
    "",
    "#",
    "#/",
    "#/unknown",
    "#/tasks/extra",
    "#/constructor",
    "#/%ZZ",
    "#/teamwork",
  ]) {
    assert.equal(resolveRoute(hash), "dashboard");
  }
});
