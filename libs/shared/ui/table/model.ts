/** مقدارهای نمایشی ممکن است JSX باشند. جست‌وجو و ترتیب فقط روی مقدار خام ستون انجام می‌شوند. */
export type Value = string | number | boolean | null | undefined;
export type Accessor<T> = { id: string; read?: (row: T) => Value };
export type Sort = { id: string; desc: boolean };
const cmp = new Intl.Collator("fa", { numeric: true, sensitivity: "base" });
function normalize(text: string) {
  return text
    .trim()
    .toLowerCase()
    .replaceAll("ي", "ی")
    .replaceAll("ك", "ک")
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15));
}
export function queryRows<T>(
  rows: readonly T[],
  columns: readonly Accessor<T>[],
  query: string,
  sort?: Sort,
) {
  const q = normalize(query);
  const filtered = q
    ? rows.filter((row) =>
        columns.some(
          (c) => c.read && normalize(String(c.read(row) ?? "")).includes(q),
        ),
      )
    : [...rows];
  const read = columns.find((c) => c.id === sort?.id)?.read;
  if (read)
    filtered.sort((a, b) => {
      const x = read(a),
        y = read(b);
      if (x == null || y == null) return Number(x == null) - Number(y == null);
      const diff =
        typeof x === "number" && typeof y === "number"
          ? x - y
          : cmp.compare(String(x), String(y));
      return sort?.desc ? -diff : diff;
    });
  return filtered;
}
