import { z } from "zod";
import { invalid, request } from "./http.ts";
const id = z.number().int().positive();
const review = z.object({
  id,
  version: id,
  author: z.string(),
  stars: z.number().int().min(1).max(5),
  body: z.string().min(1).max(500),
  state: z.enum(["pending", "published", "hidden"]),
});
const chapter = z.object({
  title: z.string().trim().min(1).max(50),
  body: z.string().trim().min(1).max(400),
  theme: z.enum(["sun", "sea", "sky"]),
  visible: z.boolean(),
});
const about = z.object({ version: id, chapters: z.array(chapter).max(12) });
const community = z.object({ reviews: review.array(), about });
export type Review = z.infer<typeof review>;
export type Chapter = z.infer<typeof chapter>;
export type About = z.infer<typeof about>;
export type Content = z.infer<typeof community>;
export const states = {
  pending: "در انتظار بررسی",
  published: "منتشر شده",
  hidden: "پنهان",
};
export function mapCommunity(data: unknown, admin = false) {
  const parsed = community.safeParse(data);
  if (!parsed.success) return invalid();
  const result = parsed.data;
  if (
    !admin &&
    (result.reviews.some((r) => r.state !== "published") ||
      result.about.chapters.some((c) => !c.visible))
  )
    return invalid();
  return result;
}
function done(_: unknown, status: number) {
  if (status !== 204) invalid();
}
export async function readCommunity(admin: boolean, signal: AbortSignal) {
  return await request(
    { url: admin ? "admin/community" : "community", signal },
    (v) => mapCommunity(v, admin),
  );
}
export async function mine(signal: AbortSignal) {
  return await request(
    { url: "customer/review", signal },
    (v) => (review.array().max(1).safeParse(v).data ?? invalid())[0],
  );
}
export async function submitReview(body: string, stars: number) {
  await request(
    { method: "PUT", url: "customer/review", data: { body, stars } },
    done,
  );
}
export async function moderate(
  r: Review,
  state: "hidden" | "published" | "delete",
) {
  await request(
    {
      method: "PUT",
      url: "admin/community/reviews/" + r.id,
      params: { version: r.version, state },
    },
    done,
  );
}
export async function saveAbout(data: About) {
  await request(
    {
      method: "PUT",
      url: "admin/community/about",
      data: about.safeParse(data).data ?? invalid(),
    },
    done,
  );
}
