import { z } from "zod";
import { api, invalid, request } from "./http.ts";
const slide = z.object({
  imageId: z.number().int().positive(),
  title: z.string().trim().min(1).max(60),
  subtitle: z.string().max(140),
  enabled: z.boolean(),
  audience: z.enum(["customer", "pwa", "both"]),
});
const schema = z.object({
  version: z.number().int().positive(),
  seconds: z.number().int().min(3).max(20),
  slides: z.array(slide).max(12),
});
export type Deck = z.infer<typeof schema>;
export type Slide = z.infer<typeof slide>;
export type Panel = "customer" | "pwa";
export const mapDeck = (data: unknown) =>
  schema.safeParse(data).data ?? invalid();
const url = (panel: Panel | "admin") =>
  panel === "admin" ? "admin/slides" : "home/" + panel + "/slides";
export const slideImage = (panel: Panel | "admin", id: number) =>
  api + (panel === "admin" ? "admin/gallery" : url(panel)) + "/" + id;
export async function readDeck(panel: Panel | "admin", signal: AbortSignal) {
  return await request({ url: url(panel), signal }, mapDeck);
}
export async function publish(deck: Deck) {
  await request(
    { url: url("admin"), method: "PUT", data: mapDeck(deck) },
    (_, status) => {
      if (status !== 204) invalid();
    },
  );
}
export function moveSlide<T>(items: T[], index: number, to: number) {
  if (to < 0 || to >= items.length || index < 0 || index >= items.length)
    return items;
  const result = items.slice();
  result.splice(to, 0, ...result.splice(index, 1));
  return result;
}
