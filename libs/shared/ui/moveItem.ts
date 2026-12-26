export type DragItem = { id: string; title: string };
export type DragList<T extends DragItem> = {
  id: string;
  title: string;
  items: T[];
};
export type DropTarget = { listId: string; index: number };

// اندیس مقصد، فاصلهٔ بین دو کارت پیش از حذف کارت مبدأ است.
export function moveItem<T extends DragItem>(
  lists: DragList<T>[],
  id: string,
  target: DropTarget,
) {
  const source = lists.find((list) =>
    list.items.some((item) => item.id === id),
  );
  const destination = lists.find((list) => list.id === target.listId);
  if (
    !source ||
    !destination ||
    !Number.isInteger(target.index) ||
    target.index < 0 ||
    target.index > destination.items.length
  )
    return lists;
  const from = source.items.findIndex((item) => item.id === id);
  const position =
    target.index - (source === destination && from < target.index ? 1 : 0);
  if (source === destination && position === from) return lists;
  const item = source.items[from];
  return lists.map((list) => {
    if (list !== source && list !== destination) return list;
    const items = [...list.items];
    if (list === source) items.splice(from, 1);
    if (list === destination) items.splice(position, 0, item);
    return { ...list, items };
  });
}
