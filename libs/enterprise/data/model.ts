import { z } from "zod";
export const products = [
  { title: "هدفون استودیو", category: "صدا", price: 3480000, tint: "#d2e7dc" },
  {
    title: "ساعت هوشمند",
    category: "پوشیدنی",
    price: 4250000,
    tint: "#ffdfb4",
  },
  {
    title: "کیبورد مکانیکی",
    category: "میز کار",
    price: 2690000,
    tint: "#dddafa",
  },
  { title: "اسپیکر همراه", category: "صدا", price: 1560000, tint: "#ffd7d2" },
  { title: "چراغ مطالعه", category: "میز کار", price: 980000, tint: "#f8eabf" },
  {
    title: "دوربین دیجیتال",
    category: "تصویر",
    price: 8350000,
    tint: "#cce2f7",
  },
];
export const states = [
  "در انتظار بررسی",
  "آماده ارسال",
  "در مسیر",
  "تحویل شده",
  "لغو شده",
];
const line = z
  .object({
    product: z.int().nonnegative(),
    snapshot: z
      .object({ title: z.string().min(1), price: z.int().positive() })
      .optional(),
    qty: z.int().min(1).max(99),
  })
  .refine((l) => !!l.snapshot || !!products[l.product]);
export const schema = z.object({
  version: z.literal(1),
  basket: z.array(line),
  orders: z.array(
    z.object({
      id: z.string(),
      lines: z.array(line).min(1),
      zone: z.string().min(1).max(70),
      stage: z.int().min(0).max(4),
      at: z.number(),
    }),
  ),
});
export type Data = z.infer<typeof schema>;
export type Order = Data["orders"][number];
export const money = (n: number) => n.toLocaleString("fa-IR") + " تومان";
export type Offer = { id: number; title: string; price: number; stock: number };
export function lineProduct(l: Data["basket"][number]) {
  return l.snapshot ?? products[l.product];
}
export function checkBasket(lines: Data["basket"], offers: Offer[]) {
  return lines.every((l) => {
    const p = offers.find((p) => p.id === l.product);
    return (
      p &&
      p.stock >= l.qty &&
      p.price === lineProduct(l).price &&
      p.title === lineProduct(l).title
    );
  });
}
export function salesByProduct(orders: Order[]) {
  const sales = new Map<
    number,
    { title: string; qty: number; amount: number }
  >();
  for (const o of orders)
    if (o.stage === 3)
      for (const l of o.lines) {
        const product = lineProduct(l),
          row = sales.get(l.product) ?? {
            title: product.title,
            qty: 0,
            amount: 0,
          };
        row.qty += l.qty;
        row.amount += product.price * l.qty;
        sales.set(l.product, row);
      }
  return [...sales];
}
export const total = (lines: Data["basket"]) =>
  lines.reduce((sum, l) => sum + lineProduct(l).price * l.qty, 0);
export function seed(): Data {
  return {
    version: 1,
    basket: [],
    orders: ["ونک", "سعادت‌آباد", "یوسف‌آباد", "جردن", "نیاوران"].map(
      (zone, i) => ({
        zone,
        id: String(6105 - i),
        at: Date.now() - i * 3600000,
        stage: [0, 1, 1, 2, 3][i],
        lines: [{ product: i, qty: 1 }],
      }),
    ),
  };
}
export type Action =
  | { type: "quantity"; product: number; delta: number; offer?: Offer }
  | { type: "checkout"; zone: string; offers?: Offer[] }
  | {
      type: "transition";
      id: string;
      stage: number;
      panel: "pwa" | "admin" | "customer";
    };
export function reduce(data: Data, action: Action): Data {
  if (action.type === "quantity") {
    const { product, delta } = action;
    const qty =
      (data.basket.find((l) => l.product === product)?.qty ?? 0) + delta;
    const previous = data.basket.find((l) => l.product === product);
    const offer = action.offer;
    if (offer && offer.id !== product) throw Error("شناسه محصول نادرست است.");
    if (
      qty < 0 ||
      qty > 99 ||
      (delta > 0 && offer && qty > offer.stock) ||
      (!offer && !products[product] && !previous)
    )
      throw Error("تعداد معتبر نیست.");
    const basket = data.basket.filter((l) => l.product !== product);
    if (qty)
      basket.push({
        product,
        qty,
        ...(offer
          ? { snapshot: { title: offer.title, price: offer.price } }
          : previous?.snapshot
            ? { snapshot: previous.snapshot }
            : {}),
      });
    return { ...data, basket: basket.sort((a, b) => a.product - b.product) };
  }
  if (action.type === "checkout") {
    if (action.offers && !checkBasket(data.basket, action.offers))
      throw Error("قیمت یا موجودی تغییر کرده است. سبد را بررسی کنید.");
    const zone = action.zone.trim();
    if (!zone || zone.length > 70 || !data.basket.length)
      throw Error("سبد و منطقهٔ تحویل را بررسی کنید.");
    const order = {
      id: String(Number(data.orders[0]?.id ?? 6105) + 1),
      at: Date.now(),
      stage: 0,
      zone,
      lines: data.basket,
    };
    return { ...data, basket: [], orders: [order, ...data.orders] };
  }
  const { id, stage, panel } = action;
  const order = data.orders.find((o) => o.id === id);
  if (
    !order ||
    !(
      (order.stage === 0 &&
        ((stage === 4 && panel !== "pwa") ||
          (stage === 1 && panel === "admin"))) ||
      (panel === "pwa" &&
        [1, 2].includes(order.stage) &&
        stage === order.stage + 1)
    )
  )
    throw Error("وضعیت سفارش تغییر کرده است. دوباره بررسی کنید.");
  return {
    ...data,
    orders: data.orders.map((o) => (o.id === id ? { ...o, stage } : o)),
  };
}
