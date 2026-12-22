import { collection } from "../../../shared";
import type { Task } from "../types";
export const useTasks = collection<Task>("roozin-tasks");
