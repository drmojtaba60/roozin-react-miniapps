/** قرارداد ذخیره‌سازی ملاقات در IndexedDB */
export type Meeting = {
  id: string;
  /** تعداد روزها از مبدأ یونیکس. این مقدار فقط روز تقویمی را مشخص می‌کند. */
  date: number;
  /** ساعت محلی با قالب ۲۴ ساعته و دو رقم برای هر جزء (HH:mm). */
  time: string;
  title: string;
  note: string;
  /** اندیس در آرایهٔ colors. تغییر ترتیب آرایه، رنگ ملاقات‌های قبلی را هم عوض می‌کند. */
  color: number;
};
