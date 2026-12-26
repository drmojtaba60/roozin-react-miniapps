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
import { newProducts } from "./products";
const icons = {
  Timer,
  BookOpen,
  Wallet,
  CloudSun,
  Layers,
  Activity,
  Map,
  Lightbulb,
};
const products: Product[] = newProducts.map(({ symbol, ...item }) => ({
  ...item,
  icon: icons[symbol],
}));
export function NewProducts({
  items = products,
}: {
  items?: readonly Product[];
}) {
  return <ProductRail title="محصولات جدید" icon={<Sparkles />} items={items} />;
}
