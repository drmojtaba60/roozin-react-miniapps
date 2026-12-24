import {
  Tag,
  Palette,
  Notebook,
  PanelsTopLeft,
  ChartPie,
  CalendarDays,
  Shapes,
  LayoutGrid,
  PenTool,
} from "lucide-react";
import { ProductRail, type Product } from "../../shared/ProductRail";
const samples: [string, string, Product["icon"], number, number][] = [
  ["رنگین", "پالت رنگ", Palette, 250000, 20],
  ["دفتر روزانه", "قالب یادداشت", Notebook, 180000, 30],
  ["پنل مدیریت", "قالب وب", PanelsTopLeft, 850000, 40],
  ["گزارش‌ساز", "نمودارها", ChartPie, 420000, 25],
  ["تقویم رومیزی", "برنامه‌ریزی", CalendarDays, 320000, 15],
  ["نشانک", "مجموعه آیکون", Shapes, 260000, 50],
  ["شبکه", "کیت طراحی", LayoutGrid, 600000, 35],
  ["قلم", "ابزار طراحی", PenTool, 240000, 10],
];
const products: Product[] = samples.map(
  ([title, category, icon, price, discount], i) => ({
    id: "sale-" + i,
    title,
    category,
    icon,
    price,
    discount,
  }),
);
export function DiscountedProducts({
  items = products,
}: {
  items?: readonly Product[];
}) {
  return (
    <ProductRail title="محصولات تخفیف‌خورده" icon={<Tag />} items={items} />
  );
}
