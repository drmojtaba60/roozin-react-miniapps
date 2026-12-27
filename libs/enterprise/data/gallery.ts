import { api, request, invalid, record } from "./http.ts";
import type { Scope } from "./memberApi.ts";
export type Caption = { name: string; category: string; description: string };
export type Picture = Caption & {
  id: number;
  version: number;
  created: number;
  updated: number;
};
export const initial = {
  q: "",
  category: "",
  sort: "created",
  asc: false,
  from: "",
  until: "",
  modified: false,
  page: 1,
  size: 6,
};
function positive(n: unknown): n is number {
  return typeof n === "number" && Number.isSafeInteger(n) && n > 0;
}
function mapPicture(v: unknown): Picture {
  if (!record(v)) return invalid();
  const { id, version, created, updated, name, category, description } = v;
  if (
    !positive(id) ||
    !positive(version) ||
    !positive(created) ||
    !positive(updated) ||
    typeof name !== "string" ||
    typeof category !== "string" ||
    typeof description !== "string"
  )
    return invalid();
  return { id, version, created, updated, name, category, description };
}
export function mapGallery(v: unknown) {
  if (
    !record(v) ||
    !Array.isArray(v.items) ||
    !Array.isArray(v.categories) ||
    !v.categories.every((c): c is string => typeof c === "string") ||
    typeof v.total !== "number" ||
    !Number.isSafeInteger(v.total) ||
    v.total < v.items.length
  )
    return invalid();
  return {
    items: v.items.map(mapPicture),
    categories: v.categories,
    total: v.total,
  };
}
export function params(f: typeof initial) {
  const { from, until, asc, modified, ...rest } = f;
  const end = new Date(until + "T00:00:00");
  end.setDate(end.getDate() + 1);
  return {
    ...rest,
    asc: String(asc),
    modified: String(modified),
    ...(from ? { from: new Date(from + "T00:00:00").getTime() } : {}),
    ...(until ? { until: end.getTime() } : {}),
  };
}
export const imageUrl = (scope: Scope, p: Picture, thumb = false) =>
  api + scope + "/gallery/" + p.id + "?thumb=" + thumb;
const url = "admin/gallery";
export const galleryApi = {
  async list(scope: Scope, f: typeof initial, signal: AbortSignal) {
    return await request(
      { url: scope + "/gallery", params: params(f), signal },
      mapGallery,
    );
  },
  async add(
    input: Caption,
    file: File,
    progress?: (percent: number) => void,
    signal?: AbortSignal,
  ) {
    const data = new FormData();
    for (const [key, value] of Object.entries(input)) data.append(key, value);
    data.append("image", file);
    return await request(
      {
        url,
        method: "POST",
        data,
        signal,
        onUploadProgress: ({ loaded, total }) => {
          if (total)
            progress?.(Math.min(99, Math.floor((100 * loaded) / total)));
        },
      },
      mapPicture,
    );
  },
  async edit(p: Picture, data: Caption) {
    return await request(
      {
        url: url + "/" + p.id,
        method: "PUT",
        params: { version: p.version },
        data,
      },
      mapPicture,
    );
  },
  async remove(p: Picture) {
    await request(
      {
        url: url + "/" + p.id,
        method: "DELETE",
        params: { version: p.version },
      },
      (_, s) => {
        if (s !== 204) invalid();
      },
    );
  },
};
