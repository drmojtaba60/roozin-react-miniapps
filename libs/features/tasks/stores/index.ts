import { draft } from "../mappers/draft";
import { taskSchema } from "../schemas/task";
import { collection } from "../../../shared";
import type { Task } from "../types";
export const useTasks = collection<Task>("roozin-tasks", taskSchema, draft);
