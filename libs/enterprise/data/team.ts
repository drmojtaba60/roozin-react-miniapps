import { z } from "zod";
import type { Scope } from "./memberApi";
import { invalid, request } from "./http.ts";
export const labels = {
  todo: "برای انجام",
  doing: "در حال انجام",
  review: "بازبینی",
  done: "انجام شده",
};
export const levels = { high: "فوری", normal: "معمولی", low: "کم" };
const id = z.number().int().positive();
const input = z.object({
  title: z.string(),
  description: z.string(),
  assignee: id.nullable(),
  due: z.iso.date().nullable(),
  stage: z.enum(["todo", "doing", "review", "done"]),
  priority: z.enum(["high", "normal", "low"]),
});
const item = z.object({ id: z.uuid(), data: input });
const board = z.object({
  id,
  version: id,
  owner: id,
  name: z.string(),
  manage: z.boolean(),
  members: z.array(
    z.object({ id, name: z.string(), avatarVersion: id.nullish() }),
  ),
  tasks: z.array(item),
});
export type Project = z.infer<typeof board>;
export type Task = z.infer<typeof item>;
export type Work = z.infer<typeof input>;
export type Stage = Work["stage"];
export const stages = Object.keys(labels) as Stage[];
export type Command =
  | { action: "rename"; name: string }
  | { action: "delete" }
  | { action: "invite"; email: string }
  | { action: "orderMember"; member: number; position: number }
  | { action: "invite" | "exclude"; member: number }
  | { action: "save"; input: Work; taskId?: string }
  | { action: "remove"; taskId: string }
  | { action: "move"; taskId: string; stage: Stage; before?: string }
  | {
      action: "transfer";
      taskId: string;
      destination: number;
      destinationVersion: number;
    };
export function mapBoards(data: unknown) {
  const result = board.array().safeParse(data);
  return result.success ? result.data : invalid();
}
export function teamApi(scope: Scope) {
  const url = scope + "/projects";
  return {
    async list(signal: AbortSignal) {
      return await request({ url, signal }, mapBoards);
    },
    async create(name: string) {
      return await request(
        { url, method: "POST", data: { name } },
        (v) => id.safeParse(v).data ?? invalid(),
      );
    },
    async apply(project: Project, command: Command) {
      await request(
        {
          url: url + "/" + project.id,
          method: "PUT",
          data: { ...command, version: project.version },
        },
        (_, s) => {
          if (s !== 204) invalid();
        },
      );
    },
  };
}
export function visible(
  tasks: Task[],
  mine: boolean,
  actor: number,
  query: string,
) {
  const q = query.trim().toLowerCase();
  return tasks.filter(
    ({ data: t }) =>
      (!mine || actor === t.assignee) &&
      [t.title, t.description].some((v) => v.toLowerCase().includes(q)),
  );
}
export function mayMove(project: Project, task: Task, user: number) {
  return project.manage || task.data.assignee === user;
}
