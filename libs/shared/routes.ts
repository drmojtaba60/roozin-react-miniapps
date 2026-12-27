// ترتیب منو و عنوان صفحه‌ها در یک محل نگهداری می‌شوند.
export const routes = {
  dashboard: "داشبورد",
  builder: "داشبوردساز",
  crm: "مدیریت مشتریان",
  gantt: "گانت چارت",
  forms: "فرم‌ساز",
  calendar: "تقویم ماهانه",
  tasks: "کارهای من",
  notes: "یادداشت‌ها",
  habits: "عادت‌ها",
  expenses: "هزینه‌ها",
  karbon: "کاربن",
  team: "تیم و محصولات",
  shop: "فروشگاه",
  doctor: "وقت دکتر",
  chat: "دستیار روزین",
  forum: "انجمن برنامه‌نویسی",
  flows: "مدیریت فرایندها",
  market: "طلا و ارز",
  pomodoro: "پومودورو",
  fitness: "مدیریت ورزش",
  views: "نماها",
  comments: "نظرات",
  ui: "دموی کامپوننت‌ها",
} as const;
export type Route = keyof typeof routes;
export const routeNames = Object.keys(routes) as Route[];


const appBase = import.meta.env?.BASE_URL ?? "/";
export function hrefFor(route: Route, base = appBase) {
  return base + route + "/";
}
export function resolveRoute(pathname: string, base = appBase): Route {
  const path = pathname.split("?", 1)[0].replace(/\/+$/, "") + "/";
  return routeNames.find((name) => hrefFor(name, base) === path) ?? "dashboard";
}
