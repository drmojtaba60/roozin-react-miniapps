import type { Task } from "../types";
/** قرارداد خواندن کارهای تاریخ‌دار برای مصرف‌کنندگان خارج از فیچر */
export type ScheduledTasks = ReadonlyMap<number, Task[]>;
