import {
  Sparkles,
  Layers,
  Timer,
  BookOpen,
  Wallet,
  CloudSun,
  Activity,
  Map,
  Lightbulb,
} from "lucide-react";
import { ProductRail, type Product } from "../../shared/ProductRail";
const samples: [string, string, Product["icon"], number][] = [
  ["تمرکز", "تایمر کار", Timer, 120000],
  ["خوانا", "دفتر مطالعه", BookOpen, 195000],
  ["حسابیار", "مدیریت مالی", Wallet, 370000],
  ["صبح نو", "برنامه روزانه", CloudSun, 140000],
  ["لایه‌ها", "سیستم طراحی", Layers, 720000],
  ["ضربان", "پیگیری عادت", Activity, 210000],
  ["مسیر", "نقشه راه", Map, 335000],
  ["جرقه", "دفتر ایده‌ها", Lightbulb, 150000],
];
const products: Product[] = samples.map(
  ([title, category, icon, price], i) => ({
    id: "new-" + i,
    title,
    category,
    icon,
    price,
  }),
);
export function NewProducts({
  items = products,
}: {
  items?: readonly Product[];
}) {
  return <ProductRail title="محصولات جدید" icon={<Sparkles />} items={items} />;
}
