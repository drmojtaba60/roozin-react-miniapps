import { useState, type ReactNode } from "react";
import { ChevronLeft, Folder, FolderOpen, File } from "lucide-react";
export type TreeNode = {
  id: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  children?: readonly TreeNode[];
};
/** شناسهٔ هر گره در کل درخت یکتا است. باز کردن شاخه مستقل از انتخاب گره است. */
export function Tree({
  nodes,
  label,
  value,
  onChange,
  defaultExpanded = [],
}: {
  nodes: readonly TreeNode[];
  label: string;
  value?: string;
  onChange: (id: string) => void;
  defaultExpanded?: readonly string[];
}) {
  const [open, set] = useState(() => new Set(defaultExpanded));
  function toggle(id: string) {
    set((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function branch(items: readonly TreeNode[]): ReactNode {
    return (
      <ul>
        {items.map((n) => {
          const folder = !!n.children?.length,
            expanded = open.has(n.id);
          return (
            <li key={n.id}>
              <div>
                {folder ? (
                  <button
                    type="button"
                    aria-label={(expanded ? "بستن " : "باز کردن ") + n.label}
                    aria-expanded={expanded}
                    onClick={() => toggle(n.id)}
                  >
                    <ChevronLeft />
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  disabled={n.disabled}
                  aria-pressed={value === n.id}
                  onClick={() => onChange(n.id)}
                >
                  {n.icon ??
                    (folder ? (
                      expanded ? (
                        <FolderOpen />
                      ) : (
                        <Folder />
                      )
                    ) : (
                      <File />
                    ))}
                  {n.label}
                </button>
              </div>
              {folder && expanded && branch(n.children!)}
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <div role="group" aria-label={label} className="ru-tree">
      {branch(nodes)}
    </div>
  );
}
