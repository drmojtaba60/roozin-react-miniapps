import test from "node:test";
import assert from "node:assert/strict";
import {
  NativeModalService as service,
  nativeModalStore as store,
} from "../ui/NativeModalService.ts";

const cancelled = { ok: false, data: undefined };
test.afterEach(() => service.cancelAll());

test("پیام متنی و حفظ هویت داده و گزینه‌ها", async () => {
  const payload = { id: 7 };
  const pending = service.open("عنوان", "پیام", payload, {
    size: "xl",
    drawer: true,
    placement: "bottom",
  });
  const entry = store.current();
  assert.equal(entry.content, "پیام");
  assert.equal(entry.options.placement, "bottom");
  entry.confirm();
  assert.equal((await pending).data, payload);
  assert.equal(store.current(), undefined);
});

test("فرم پویا، خروجی صفر و بی‌اثر بودن پاسخ تکراری", async () => {
  const first = service.open("اول", () => null, { count: 3 });
  const second = service.open("دوم", "تأیید", false);
  const { payload, ok, cancel } = store.current().content.props;
  assert.equal(payload.count, 3);
  ok(0);
  cancel();
  ok(5);
  assert.deepEqual(await first, { ok: true, data: 0 });
  assert.equal(store.current().title, "دوم");
  store.current().confirm();
  assert.deepEqual(await second, { ok: true, data: false });
});

test("لغو مستقل عضو صف و درخواست فعال با AbortSignal", async () => {
  const a = new AbortController(),
    b = new AbortController();
  const first = service.open("اول", "پیام", 1, { signal: a.signal });
  const second = service.open("دوم", "پیام", 2, { signal: b.signal });
  const third = service.open("سوم", "پیام");
  b.abort();
  assert.deepEqual(await second, cancelled);
  assert.equal(store.current().title, "اول");
  a.abort();
  assert.deepEqual(await first, cancelled);
  assert.equal(store.current().title, "سوم");
  service.cancelCurrent();
  assert.deepEqual(await third, cancelled);
  assert.deepEqual(
    await service.open("لغو", "پیام", 1, { signal: b.signal }),
    cancelled,
  );
  assert.equal(store.current(), undefined);
});

test("لغو همهٔ پنجره‌ها و قطع اشتراک", async () => {
  const history = [];
  const unsubscribe = store.subscribe(() =>
    history.push(store.current()?.title),
  );
  const pending = [1, 2, 3].map((n) => service.open(String(n), "متن"));
  service.cancelAll();
  unsubscribe();
  assert.deepEqual(await Promise.all(pending), [
    cancelled,
    cancelled,
    cancelled,
  ]);
  const again = service.open("تازه", "متن");
  store.current().confirm();
  assert.deepEqual(await again, { ok: true, data: undefined });
  assert.deepEqual(history, ["1", undefined]);
});
