import { z } from "zod";
import { invalid, request } from "./http.ts";
const id = z.number().int().positive();
const category = z.object({
  id,
  name: z.string().min(1),
  parent: id.nullable(),
  active: z.boolean(),
});
const product = z.object({
  id: z.number().int().nonnegative(),
  title: z.string().min(1),
  category: id,
  sku: z.string().min(1),
  description: z.string(),
  stock: z.number().int().nonnegative(),
  price: id,
  image: id.nullable(),
  active: z.boolean(),
});
const inventory = z.object({
  version: id,
  categories: category.array(),
  products: product.array(),
});
export type Catalog = z.infer<typeof inventory>;
export type Category = z.infer<typeof category>;
export type Product = z.infer<typeof product>;
export type Change =
  | { action: "category"; id?: number; category: Category }
  | { action: "product"; id?: number; product: Product }
  | { action: "deleteProduct" | "deleteCategory"; id: number };
export function trail(categories: Category[], id: number | null) {
  const path: Category[] = [];
  while (id !== null) {
    const node: Category | undefined = categories.find((c) => c.id === id);
    if (!node || path.length >= 8) return invalid();
    path.unshift(node);
    id = node.parent;
  }
  return path;
}
export function mapInventory(data: unknown, admin = false) {
  const parsed = inventory.safeParse(data);
  if (!parsed.success) return invalid();
  const result = parsed.data;
  if (
    new Set(result.categories.map((c) => c.id)).size !==
      result.categories.length ||
    new Set(result.products.map((p) => p.id)).size !== result.products.length
  )
    return invalid();
  for (const c of result.categories) {
    trail(result.categories, c.id);
    if (!admin && !c.active) return invalid();
  }
  for (const p of result.products) {
    if (
      !result.categories.some((c) => c.id === p.category) ||
      (!admin && !p.active)
    )
      return invalid();
  }
  return result;
}
export async function fetchCatalog(admin = false, signal?: AbortSignal) {
  return await request(
    { url: admin ? "admin/catalog" : "catalog", signal },
    (v) => mapInventory(v, admin),
  );
}
export async function commit(version: number, change: Change) {
  await request(
    { method: "PUT", url: "admin/catalog", data: { ...change, version } },
    (_, status) => {
      if (status !== 204) invalid();
    },
  );
}
export function branch(categories: Category[], root: number | null) {
  return new Set(
    categories
      .filter(
        (c) =>
          root === null || trail(categories, c.id).some((t) => t.id === root),
      )
      .map((c) => c.id),
  );
}
export function searchText(value: string) {
  return value
    .toLowerCase()
    .replaceAll("ي", "ی")
    .replaceAll("ك", "ک")
    .replace(/[\s\u200c]/g, "");
}
