import { z } from "zod";
import { invalid, request } from "./http.ts";
const provider = z.object({
  id: z.uuid(),
  name: z.string(),
  baseUrl: z.string(),
  models: z.array(z.string()),
  model: z.string(),
  enabled: z.boolean(),
});
const setting = z.object({
  name: z.string(),
  value: z.string(),
  kind: z.enum(["text", "number", "boolean", "json", "secret"]),
});
const state = z.object({
  version: z.int(),
  selected: z.uuid().nullable(),
  providers: z.array(provider),
  settings: z.array(setting),
  allowed: z.array(z.string()),
});
export type Config = z.infer<typeof state>;
export type Setting = z.infer<typeof setting>;
export type Draft = Omit<z.infer<typeof provider>, "id"> & {
  id?: string;
  apiKey: string;
};
export type Change =
  | { action: "save"; provider: Draft }
  | { action: "set" | "remove"; setting: Setting }
  | { action: "select" | "toggle"; id: string };
const url = "admin/settings";
export const readConfig = (signal: AbortSignal) =>
  request({ url, signal }, parseConfig);
export function parseConfig(value: unknown) {
  return state.safeParse(value).data ?? invalid();
}
export const updateConfig = (version: number, change: Change) =>
  request({ url, method: "POST", data: { ...change, version } }, parseConfig);
const response = z.object({ models: z.array(z.string()), ms: z.int() });
export const probe = (draft: Draft, discover: boolean) =>
  request(
    {
      url: url + "/probe",
      method: "POST",
      params: { discover: String(discover) },
      data: draft,
      timeout: 30000,
    },
    (d) => response.safeParse(d).data ?? invalid(),
  );
