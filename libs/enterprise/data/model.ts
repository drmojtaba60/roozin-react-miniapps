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
const line = z.object({
  product: z
    .int()
    .min(0)
    .max(products.length - 1),
  qty: z.int().min(1).max(99),
});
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
export const total = (lines: Data["basket"]) =>
  lines.reduce((sum, l) => sum + products[l.product].price * l.qty, 0);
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
  | { type: "quantity"; product: number; delta: number }
  | { type: "checkout"; zone: string }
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
    if (qty < 0 || qty > 99 || !products[product])
      throw Error("تعداد معتبر نیست.");
    const basket = data.basket.filter((l) => l.product !== product);
    if (qty) basket.push({ product, qty });
    return { ...data, basket: basket.sort((a, b) => a.product - b.product) };
  }
  if (action.type === "checkout") {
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
