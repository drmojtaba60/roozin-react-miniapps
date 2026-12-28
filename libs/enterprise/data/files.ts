import { z } from "zod";
import { api, request, invalid } from "./http.ts";
import type { Scope } from "./memberApi";
export const limit = 10 * 1024 * 1024;
const item = z.object({
  id: z.uuid(),
  name: z.string().min(1),
  size: z.number().int().positive(),
  created: z.iso.datetime({ offset: true }),
});
export type StoredFile = z.infer<typeof item>;
export function receipt(
  data: unknown,
  id: string,
  file: Pick<File, "name" | "size">,
) {
  const result = item.safeParse(data);
  if (
    !result.success ||
    result.data.id !== id ||
    result.data.size !== file.size ||
    result.data.name !== file.name
  )
    return invalid();
  return result.data;
}
export function filesApi(scope: Scope) {
  const url = scope + "/files";
  return {
    async list(signal: AbortSignal) {
      return await request(
        { url, signal },
        (data) => item.array().safeParse(data).data ?? invalid(),
      );
    },
    async upload(
      file: File,
      id: string,
      signal: AbortSignal,
      progress: (loaded: number) => void,
    ) {
      return await request(
        {
          url: url + "/" + id,
          method: "PUT",
          params: { name: file.name },
          data: file,
          headers: { "Content-Type": "application/octet-stream" },
          timeout: 600000,
          signal,
          onUploadProgress: (e) => progress(e.loaded),
        },
        (data) => receipt(data, id, file),
      );
    },
    download: (id: string) => api + url + "/" + id,
    async remove(id: string) {
      await request({ method: "DELETE", url: url + "/" + id }, (_, status) => {
        if (status !== 204) invalid();
      });
    },
  };
}
