export type CommentItem = {
  id: string;
  parent: string | null;
  author: string;
  body: string;
  created: number;
  sample?: boolean;
  mine: boolean;
  likes: number;
  liked?: boolean;
  edited?: boolean;
  deleted?: boolean;
};
export function threadRows(
  items: readonly CommentItem[],
  closed: ReadonlySet<string>,
  order: "new" | "popular" | "old",
) {
  const groups = new Map<string | null, CommentItem[]>();
  for (const item of items) {
    const group = groups.get(item.parent) ?? [];
    group.push(item);
    groups.set(item.parent, group);
  }
  for (const [parent, group] of groups) {
    group.sort((a, b) => {
      if (parent !== null || order === "old") return a.created - b.created;
      const score = (c: CommentItem) =>
        c.deleted ? 0 : c.likes + Number(!!c.liked);
      return (
        (order === "popular" ? score(b) - score(a) : 0) || b.created - a.created
      );
    });
  }
  type Row = { item: CommentItem; depth: number; children: number };
  const rows: Row[] = [];
  const stack = (groups.get(null) ?? [])
    .map((item) => ({ item, depth: 0 }))
    .reverse();
  while (stack.length) {
    const { item, depth } = stack.pop()!;
    const children = groups.get(item.id) ?? [];
    rows.push({ item, depth, children: children.length });
    if (!closed.has(item.id))
      for (let i = children.length - 1; i >= 0; i--)
        stack.push({ item: children[i], depth: depth + 1 });
  }
  return rows;
}
