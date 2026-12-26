// ترتیب منو و عنوان صفحه‌ها در یک محل نگهداری می‌شوند.
export const routes = {
  dashboard: "داشبورد",
  calendar: "تقویم ماهانه",
  tasks: "کارهای من",
  notes: "یادداشت‌ها",
  habits: "عادت‌ها",
  expenses: "هزینه‌ها",
  karbon: "کاربن",
  team: "تیم و محصولات",
  ui: "دموی کامپوننت‌ها",
} as const;
export type Route = keyof typeof routes;
export const routeNames = Object.keys(routes) as Route[];

export function hrefFor<T extends Route>(route: T) {
  return `#/${route}` as const;
}

export function resolveRoute(hash: string): Route {
  const path = hash.split("?", 1)[0].replace(/\/+$/, "");
  return routeNames.find((name) => hrefFor(name) === path) ?? "dashboard";
}
