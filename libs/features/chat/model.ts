import type { Route } from "../../shared/routes";
const guide: Partial<Record<Route, [string, string, string]>> = {
  doctor: [
    "پزشک|دکتر|نوبت|ویزیت",
    "تخصص یا محله را انتخاب کن، روی «دریافت نوبت» بزن و روز و ساعت را مشخص کن. نوبت‌ها آزمایشی‌اند.",
    "برای لغو، در «نوبت‌های من» روی حذف نوبت بزن و تأیید کن.",
  ],
  shop: [
    "فروشگاه|خرید|کالا|سبد|سفارش|محصول",
    "کالا را جست‌وجو کن. از روی کارت، مقایسه را بزن تا سه کالا را کنار هم ببینی. سفارش‌ها آزمایشی‌اند.",
    "در «سفارش‌ها» جزئیات سفارش‌های آزمایشی همین مرورگر را می‌بینی.",
  ],
  expenses: [
    "هزینه|خرج|مخارج|مالی",
    "در هزینه‌ها، مبلغ و دسته را ثبت کن. گزارش‌های روزانه، هفتگی و ماهانه را برای مقایسه ببین.",
    "برای بررسی روند خرج‌ها بازهٔ گزارش را تغییر بده.",
  ],
  karbon: [
    "کاربن|کانبان|برد",
    "کارت را به ستون مقصد بکش یا از دستگیرهٔ کارت مقصد را انتخاب کن.",
    "روی دستگیره بزن و ستون مقصد را انتخاب کن.",
  ],
  views: [
    "نماها|استوری|اینستاگرام|پروفایل",
    "در نماها به پروفایل برو و «ویرایش پروفایل» را انتخاب کن. عکس، کاور و معرفی را می‌توانی تغییر بدهی.",
    "در بخش پروفایل، تب‌های پست‌ها، ذخیره‌ها و پسندیده‌ها را ببین.",
  ],
  tasks: [
    "وظیفه|وظایف|تسک|کارها",
    "در کارهای من، برای هر فعالیت یک عنوان کوتاه و موعد انجام انتخاب کن.",
    "برای پیگیری، موعد و وضعیت کار را بررسی کن.",
  ],
  notes: [
    "یادداشت|دفترچه",
    "برای نگهداری متن، یک یادداشت بساز و عنوانی قابل جست‌وجو انتخاب کن.",
    "متن را در یادداشت‌ها نگه دار.",
  ],
  habits: [
    "عادت",
    "یک عادت کوچک انتخاب کن و هر روز انجام آن را ثبت کن.",
    "در عادت‌ها روند انجام فعالیت را بررسی کن.",
  ],
  calendar: [
    "تقویم",
    "برای مرور روزها و ماه‌های شمسی، تقویم ماهانه را باز کن.",
    "در تقویم بین ماه‌ها جابه‌جا شو.",
  ],
  ui: [
    "کامپوننت|اسلایدر|کاروسل|مودال|نمودار",
    "در دموی کامپوننت‌ها نمونه‌های تعاملی را امتحان کن.",
    "دکمه‌های هر نمونه گزینه‌های نمایش آن را تغییر می‌دهند.",
  ],
  comments: [
    "کامنت|نظرها|نظرات",
    "برای شروع یک رشته گفتگو، نظر بنویس و برای ادامه از پاسخ زیر همان نظر استفاده کن.",
    "پاسخ‌ها زیر نظر اصلی نمایش داده می‌شوند.",
  ],
};
const clean = (s: string) =>
  s
    .replaceAll("ي", "ی")
    .replaceAll("ك", "ک")
    .replace(/[‌\s]/g, "")
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15));
const fa = (n: number) => n.toLocaleString("fa-IR");
export function reply(
  raw: string,
  context?: Route,
): { text: string; route?: Route } {
  const q = clean(raw);
  if (q.startsWith("خلاصه")) {
    const lines = raw
      .replace(/^خلاصه(?:\s*کن)?\s*[:：]?/, "")
      .split(/[.!؟\n]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (!lines.length)
      return { text: "بعد از «خلاصه» متن چندجمله‌ای خودت را وارد کن." };
    const words = lines.map((s) =>
      Array.from(new Set(s.match(/[\p{L}]{4,}/gu))),
    );
    const freq = new Map<string, number>();
    for (const keys of words)
      for (const k of keys) freq.set(k, (freq.get(k) ?? 0) + 1);
    const ranked = words.map((keys, i) => ({
      i,
      score:
        keys.reduce((s, k) => s + freq.get(k)! - 1, 0) /
        Math.sqrt(keys.length || 1),
    }));
    return {
      text:
        "جمله‌های کلیدی\n" +
        ranked
          .sort((a, b) => b.score - a.score)
          .slice(0, Math.min(3, Math.ceil(lines.length / 2)))
          .sort((a, b) => a.i - b.i)
          .map(({ i }) => "• " + lines[i])
          .join("\n"),
    };
  }
  const duration = q.match(/(\d+)(دقیقه|ساعت)/);
  if (duration && /برنامه|تمرکز|مطالعه/.test(q)) {
    let remaining = Number(duration[1]) * (duration[2] === "ساعت" ? 60 : 1);
    if (remaining < 1 || remaining > 480)
      return { text: "برای برنامهٔ تمرکز، زمانی بین ۱ تا ۴۸۰ دقیقه انتخاب کن." };
    const steps = [];
    while (remaining > 0) {
      const n = remaining <= 30 ? remaining : 25;
      steps.push(fa(n) + " دقیقه تمرکز");
      remaining -= n;
      if (remaining) {
        steps.push("۵ دقیقه استراحت");
        remaining -= 5;
      }
    }
    return {
      text:
        "برنامهٔ پیشنهادی برای " +
        duration[0].replace(/\d+/, fa(+duration[1]) + " ") +
        "\n" +
        steps.map((s, i) => fa(i + 1) + " · " + s).join("\n"),
      route: "tasks",
    };
  }
  const route =
    (Object.keys(guide) as Route[]).find((k) =>
      guide[k]![0].split("|").some((w) => q.includes(w)),
    ) ?? (/لغو|حذف|بعدش|پیگیری|بیشتر/.test(q) ? context : undefined);
  if (route && guide[route])
    return {
      text: guide[route]![/لغو|حذف|بعدش|پیگیری|بیشتر/.test(q) ? 2 : 1],
      route,
    };
  return {
    text:
      (q.includes("سلام") ? "سلام! " : "") +
      "در حالت محلی می‌توانم راهنمای بخش‌های روزین باشم، برنامهٔ تمرکز بسازم یا جمله‌های کلیدی متن را پیدا کنم. مثلاً بنویس «برنامه تمرکز ۴۵ دقیقه» یا «خلاصه» و بعد متن را وارد کن.",
  };
}
