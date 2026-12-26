export type Product = {
  id: string;
  title: string;
  category: string;
  details: string;
  price: number;
  off: number;
  stock: number;
  rating: number;
};
export type Cart = Record<string, number>;
export const freeShipping = 2000000;
export function recentViews(ids: string[], id: string) {
  return [id, ...ids.filter((item) => item !== id)].slice(0, 8);
}
export function addComparison(ids: string[], id: string) {
  return ids.length >= 3 || ids.includes(id) ? ids : [...ids, id];
}
export function sale(p: Product) {
  return Math.round((p.price * (100 - p.off)) / 100);
}
export function summary(products: Product[], cart: Cart, express: boolean) {
  const rows = products.flatMap((p) => {
    const qty = Math.max(0, Math.min(p.stock, Math.trunc(cart[p.id] || 0)));
    return qty ? [{ p, qty }] : [];
  });
  const count = rows.reduce((n, r) => n + r.qty, 0);
  const original = rows.reduce((n, r) => n + r.qty * r.p.price, 0);
  const subtotal = rows.reduce((n, r) => n + r.qty * sale(r.p), 0);
  const delivery = !count
    ? 0
    : express
      ? 115000
      : subtotal >= freeShipping
        ? 0
        : 59000;
  return {
    rows,
    count,
    original,
    subtotal,
    discount: original - subtotal,
    delivery,
    total: subtotal + delivery,
  };
}
export function normalize(text: string) {
  return text
    .toLowerCase()
    .replaceAll("ي", "ی")
    .replaceAll("ك", "ک")
    .replace(/[\s‌-]/g, "")
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15));
}
