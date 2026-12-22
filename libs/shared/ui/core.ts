/** کلاس‌های اختیاری را بدون تبدیل مقادیر نامعتبر به رشته ترکیب می‌کند. */
export function cx(...parts: (string | false | undefined | null)[]) {
  return parts.filter(Boolean).join(" ");
}
