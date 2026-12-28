import test from "node:test";
import assert from "node:assert/strict";
import { groups, hrefFor, resolveRoute, routeNames } from "../routes.ts";

test("هر صفحه دقیقاً یک بار در سایدبار قرار دارد", () => {
  assert.deepEqual(Object.values(groups).flat().sort(), [...routeNames].sort());
});

test("پیوندهای مستقیم برای تمام صفحه‌ها", () => {
  const expected = [
    "dashboard",
    "builder",
    "crm",
    "gantt",
    "forms",
    "whiteboard",
    "calendar",
    "tasks",
    "notes",
    "habits",
    "expenses",
    "karbon",
    "team",
    "shop",
    "doctor",
    "chat",
    "forum",
    "flows",
    "market",
    "pomodoro",
    "fitness",
    "views",
    "comments",
    "ui",
  ];
  for (const name of expected) {
    assert.ok(routeNames.includes(name));
    assert.equal(hrefFor(name), "/" + name + "/");
    assert.equal(resolveRoute("/" + name), name);
  }
});
test("لینک مستقیم GitHub Pages با پارامتر نسخه و اسلش پایانی", () => {
  const url = new URL(
    "https://example.org/roozin-react-miniapps/ui/?demo=modal",
  );
  assert.equal(resolveRoute(url.pathname, "/roozin-react-miniapps/"), "ui");
  assert.equal(hrefFor("ui", "/app/"), "/app/ui/");
  assert.equal(resolveRoute("/team"), "team");
  assert.equal(resolveRoute("/tasks?next=/notes"), "tasks");
});
test("ریشه و نشانی نامعتبر به داشبورد می‌رسند", () => {
  for (const path of [
    "",
    "/other/team/",
    "/",
    "/unknown",
    "/tasks/extra",
    "/constructor",
    "/%ZZ",
    "/teamwork",
  ]) {
    assert.equal(resolveRoute(path), "dashboard");
  }
});
