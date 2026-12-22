/** فیلدهای جدید اختیاری‌اند تا داده‌های قدیمی بدون مهاجرت قابل خواندن باشند. */
export type Task = {
  id: string;
  title: string;
  done: boolean;
  priority?: number;
  category?: string;
  note?: string;
  due?: number;
};
