import test from "node:test";
import assert from "node:assert/strict";
import { step, matches, pictures } from "../model.ts";
import { readFileSync } from "node:fs";
test("پایان استوری و حرکت بین قاب‌ها", () => {
  assert.equal(step(5, 1, 6), null);
  assert.equal(step(2, -1, 6), 1);
  assert.equal(step(0, -1, 6), null);
});
test("جستجوی نام و هشتگ با حروف فارسی و عربی", () => {
  assert.ok(matches(1, "", "كيان"));
  assert.ok(matches(0, "#طبیعت", "طبيعت"));
  assert.ok(matches(0, "", "RAHA"));
  assert.equal(matches(0, "", "دریا"), false);
});
test("اعتبار فایل تصاویر محلی نماها", () => {
  for (const name of pictures)
    assert.equal(
      readFileSync("public/views/" + name + ".webp").toString("ascii", 8, 12),
      "WEBP",
    );
});
import { handleError, normalizeHandle } from "../profileModel.ts";
test("شناسهٔ شخصی و حذف پیشوند", () => {
  assert.equal(normalizeHandle(" @My.Views "), "my.views");
  assert.equal(handleError(" @My.Views "), "");
});
test("شناسهٔ نامعتبر یا رزروشده پذیرفته نمی‌شود", () => {
  for (const id of ["@RAHA.frames","a..b","ab","مریم",".user","name.","a".repeat(31)]) {
    assert.ok(handleError(id));
  }
});
