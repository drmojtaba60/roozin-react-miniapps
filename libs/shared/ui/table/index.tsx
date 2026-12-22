import { useMemo, useState, type ReactNode, type Key } from "react";
import { queryRows, type Accessor, type Sort } from "./model";
import { Button } from "../actions";
import { SearchInput } from "../fields";
import { EmptyState, Skeleton } from "../display";
export type Column<T> = Accessor<T> & {
  title: string;
  render?: (row: T) => ReactNode;
  sortable?: boolean;
};
export type TableProps<T> = {
  label: string;
  rows: readonly T[];
  columns: readonly Column<T>[];
  rowKey: (row: T) => Key;
  pageSize?: number;
  searchable?: boolean;
  loading?: boolean;
  error?: string;
  defaultSort?: Sort;
  empty?: ReactNode;
  compact?: boolean;
  selection?: {
    keys: readonly Key[];
    onChange: (keys: Key[]) => void;
    label: (row: T) => string;
  };
};
export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 mt-3">
      <Button
        size="sm"
        variant="outline"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        قبلی
      </Button>
      <span aria-live="polite">
        صفحهٔ {page.toLocaleString("fa")} از {pages.toLocaleString("fa")}
      </span>
      <Button
        size="sm"
        variant="outline"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        بعدی
      </Button>
    </div>
  );
}
/** برای داده‌های محلی، ترتیب عملیات فیلتر، مرتب‌سازی و سپس برش صفحه است. */
export function DataTable<T>({
  label,
  rows,
  columns,
  rowKey,
  pageSize = 10,
  searchable = true,
  loading,
  error,
  defaultSort,
  empty,
  compact,
  selection,
}: TableProps<T>) {
  const [sort, order] = useState(defaultSort),
    [q, query] = useState(""),
    [page, move] = useState(1);
  const list = useMemo(
    () => queryRows(rows, columns, searchable ? q : "", sort),
    [rows, columns, searchable, q, sort],
  );
  const limit = Number.isSafeInteger(pageSize) && pageSize > 0 ? pageSize : 10;
  const pages = Math.max(1, Math.ceil(list.length / limit)),
    current = Math.min(page, pages);
  // انتخاب همه فقط به صفحهٔ جاری مربوط است و انتخاب‌های صفحات دیگر را نگه می‌دارد.
  const visible = list.slice((current - 1) * limit, current * limit);
  const selected = new Set(selection?.keys);
  function toggle(items: readonly T[], checked: boolean) {
    const next = new Set(selected);
    for (const row of items) {
      if (checked) next.add(rowKey(row));
      else next.delete(rowKey(row));
    }
    selection?.onChange([...next]);
  }
  const count = visible.filter((r) => selected.has(rowKey(r))).length;
  if (error) return <div role="alert">{error}</div>;
  if (loading)
    return (
      <div role="status" aria-label="در حال بارگذاری">
        <Skeleton className="h-24" />
      </div>
    );
  return (
    <div className="min-w-0">
      {searchable && (
        <SearchInput
          label={"جست‌وجو در " + label}
          placeholder="جست‌وجو…"
          hideLabel
          value={q}
          onChange={(e) => {
            query(e.target.value);
            move(1);
          }}
        />
      )}
      {!list.length ? (
        (empty ?? (
          <EmptyState
            title={q ? "نتیجه‌ای پیدا نشد" : "داده‌ای ثبت نشده است"}
          />
        ))
      ) : (
        <div className="overflow-x-auto">
          <table className="rz-table" data-compact={compact} aria-label={label}>
            <thead>
              <tr>
                {selection && (
                  <th scope="col">
                    <input
                      type="checkbox"
                      aria-label="انتخاب صفحه"
                      checked={count === visible.length}
                      ref={(el) => {
                        if (el)
                          el.indeterminate =
                            count > 0 && count < visible.length;
                      }}
                      onChange={(e) => toggle(visible, e.target.checked)}
                    />
                  </th>
                )}
                {columns.map((c) => (
                  <th
                    key={c.id}
                    scope="col"
                    aria-sort={
                      sort?.id === c.id
                        ? sort.desc
                          ? "descending"
                          : "ascending"
                        : undefined
                    }
                  >
                    {c.read && c.sortable !== false ? (
                      <Button
                        tone="neutral"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          move(1);
                          order({
                            id: c.id,
                            desc: sort?.id === c.id && !sort.desc,
                          });
                        }}
                      >
                        {c.title}
                        <span aria-hidden>
                          {sort?.id === c.id ? (sort.desc ? "↓" : "↑") : "↕"}
                        </span>
                      </Button>
                    ) : (
                      c.title
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={rowKey(r)}>
                  {selection && (
                    <td>
                      <input
                        aria-label={selection.label(r)}
                        type="checkbox"
                        checked={selected.has(rowKey(r))}
                        onChange={(e) => toggle([r], e.target.checked)}
                      />
                    </td>
                  )}
                  {columns.map((c) => (
                    <td key={c.id}>
                      {c.render ? c.render(r) : String(c.read?.(r) ?? "—")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && <Pagination page={current} pages={pages} onChange={move} />}
    </div>
  );
}
