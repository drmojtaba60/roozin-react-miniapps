import test from "node:test";
import assert from "node:assert/strict";
import { ModalService, modalQueue } from "../ui/ModalService.ts";

const current = () => modalQueue.getState()[0];

test("تأیید متن، دادهٔ اولیه و گزینه‌های پنجره را حفظ می‌کند", async () => {
  const payload = { id: 7 };
  const pending = ModalService.open("عنوان", "پیام", payload, { size: "sm" });
  assert.equal(current().content, "پیام");
  assert.equal(current().options.size, "sm");
  current().confirm();
  const result = await pending;
  assert.equal(result.ok, true);
  assert.equal(result.data, payload);
  assert.equal(current(), undefined);
});

test("فرم پویا می‌تواند نوع دیگری از داده برگرداند", async () => {
  const Form = () => null;
  const pending = ModalService.open("تعداد", Form, { count: 1 });
  const { content, confirm } = current();
  assert.equal(content.type, Form);
  assert.equal(confirm, undefined);
  assert.equal(content.props.payload.count, 1);
  content.props.ok(0);
  assert.deepEqual(await pending, { ok: true, data: 0 });
});

test("لغو و پاسخ دیرهنگام درخواست قبلی روی پنجرهٔ بعدی اثر ندارند", async () => {
  const first = ModalService.open("اول", () => null, {});
  const second = ModalService.open("دوم", "پیام");
  const { ok, cancel } = current().content.props;
  cancel();
  ok("late");
  assert.deepEqual(await first, { ok: false, data: undefined });
  assert.equal(current().title, "دوم");
  current().confirm();
  assert.deepEqual(await second, { ok: true, data: undefined });
  assert.equal(current(), undefined);
});
