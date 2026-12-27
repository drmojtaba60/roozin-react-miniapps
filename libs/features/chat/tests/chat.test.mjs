import test from "node:test";
import assert from "node:assert/strict";
import { reply } from "../model.ts";
test("راهنما و پیگیری در همان موضوع", () => {
  const r = reply("چطور نوبت دكتر بگیرم؟");
  assert.equal(r.route, "doctor");
  assert.match(reply("چطور لغو کنم؟", r.route).text, /نوبت‌های من/);
  assert.equal(reply("مقایسه کالا", r.route).route, "shop");
});
test("تقسیم زمان و کنترل بازه", () => {
  assert.match(reply("برنامه تمرکز ۴۵ دقیقه").text, /۱۵ دقیقه تمرکز/);
  assert.match(reply("برنامه مطالعه ۹ ساعت").text, /۴۸۰/);
});
test("خلاصه از متن کاربر", () =>
  assert.match(
    reply("خلاصه: امروز باران بارید. باران ادامه داشت. هوا سرد شد.").text,
    /باران/,
  ));
