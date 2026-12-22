import type { ScheduledTasks } from "../api";
import { useMemo } from "react";
import { useTasks } from "../stores";
import { groupByDay } from "../services/group";
export function useDueTasks(): ScheduledTasks {
  const items = useTasks((s) => s.items);
  return useMemo(() => groupByDay(items), [items]);
}
