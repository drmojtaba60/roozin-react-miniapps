import type { CommentItem } from "../../shared/ui/thread";
export const clean = (s: string) =>
  s
    .toLowerCase()
    .replaceAll("ي", "ی")
    .replaceAll("ك", "ک")
    .replace(/[\s‌]/g, "");
export const count = (answers: CommentItem[]) =>
  answers.filter((a) => !a.deleted && a.parent === null).length;
export function erase(answers: CommentItem[], id: string) {
  return answers.flatMap((a) =>
    a.id !== id || !a.mine
      ? [a]
      : answers.some((b) => b.parent === id)
        ? [{ ...a, body: "", deleted: true, likes: 0, liked: false }]
        : [],
  );
}
export const examples = [
  [
    "فرانت‌اند",
    "چطور جست‌وجو را با هر بار تایپ اجرا نکنم؟",
    "در React برای هر حرف یک درخواست می‌فرستم. چطور فقط بعد از مکث کاربر درخواست ارسال شود؟",
    "React,TypeScript",
    "سارا امینی",
    "در useEffect یک تایمر بساز و در تابع پاک‌سازی تایمر قبلی را لغو کن. برای درخواست‌های در حال اجرا هم از AbortController استفاده کن.",
    "useEffect(() => {\n  const timer = setTimeout(() => search(query), 300);\n  return () => clearTimeout(timer);\n}, [query, search]);",
  ],
  [
    "بک‌اند",
    "برای صفحه‌بندی API از چه روشی استفاده کنم؟",
    "در فهرست مرتب‌شده بر اساس زمان، با درج دادهٔ جدید گاهی یک ردیف دوبار دیده می‌شود.",
    "Node.js,REST",
    "امیر مرادی",
    "آخرین زمان و شناسه را همراه هم در cursor نگه دار و در درخواست بعدی از همان ترتیب ثابت استفاده کن.",
  ],
  [
    "پایتون",
    "حذف موارد تکراری با حفظ ترتیب در پایتون",
    "می‌خواهم ترتیب اولین حضور اعداد در لیست حفظ شود.",
    "Python,List",
    "مهسا نوری",
    "برای اعداد می‌توانی از list(dict.fromkeys(values)) استفاده کنی.",
  ],
  [
    "پایگاه داده",
    "چرا ایندکس ترکیبی در این کوئری استفاده نمی‌شود؟",
    "روی دو ستون شهر و نام ایندکس دارم ولی فقط بر اساس نام جست‌وجو می‌کنم. چطور طرح اجرا را بررسی کنم؟",
    "SQL,PostgreSQL",
    "سام راد",
    "",
    "SELECT * FROM users WHERE name = $1;",
  ],
  [
    "موبایل",
    "حفظ موقعیت فهرست بعد از بازگشت به صفحه",
    "چطور در Flutter بعد از بازگشت به یک تب، موقعیت اسکرول قبلی را نگه دارم؟",
    "Flutter,Dart",
    "رها صادقی",
    "",
  ],
  [
    "ابزار و زیرساخت",
    "تفاوت git restore و git switch چیست؟",
    "برای تغییر شاخه و برگرداندن تغییرات یک فایل از کدام دستور استفاده کنم؟",
    "Git,CLI",
    "آرمان کیا",
    "برای تغییر شاخه از switch استفاده کن. restore محتوای فایل‌ها را برمی‌گرداند و ممکن است تغییرات ذخیره‌نشده را از بین ببرد.",
  ],
];
