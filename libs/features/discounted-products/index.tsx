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
import { discountedProducts } from "./products";
const icons = {
  Palette,
  Notebook,
  PanelsTopLeft,
  ChartPie,
  CalendarDays,
  Shapes,
  LayoutGrid,
  PenTool,
};
const products: Product[] = discountedProducts.map(({ symbol, ...item }) => ({
  ...item,
  icon: icons[symbol],
}));
export function DiscountedProducts({
  items = products,
}: {
  items?: readonly Product[];
}) {
  return (
    <ProductRail title="محصولات تخفیف‌خورده" icon={<Tag />} items={items} />
  );
}
