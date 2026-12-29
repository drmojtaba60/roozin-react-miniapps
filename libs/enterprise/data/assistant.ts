import { z } from "zod";
import { request, invalid } from "./http.ts";
const reply = z.object({
  text: z.string(),
  source: z.string(),
  suggestions: z.array(z.string()),
  products: z
    .array(
      z.object({
        id: z.int().nonnegative(),
        title: z.string(),
        stock: z.int().nonnegative(),
        price: z.int().positive(),
        image: z.int().positive().nullable(),
        sku: z.string(),
      }),
    )
    .max(6),
});
export type Reply = z.infer<typeof reply>;
export function mapReply(data: unknown) {
  return reply.safeParse(data).data ?? invalid();
}
export async function ask(
  text: string,
  previous: number[],
  signal: AbortSignal,
) {
  return await request(
    { url: "assistant", method: "POST", data: { text, previous }, signal },
    mapReply,
  );
}
