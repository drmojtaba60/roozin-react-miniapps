import test from "node:test";
import assert from "node:assert/strict";
import {
  sample,
  project,
  change,
  shift,
  removeTask,
  metrics,
  end,
} from "../ganttModel.ts";
const p = sample(100),
  tasks = p.tasks;
test("sample and empty projects validate", () => {
  assert.ok(project.safeParse(p).success);
  assert.deepEqual(metrics([], 100), { progress: 0, late: 0, complete: 0 });
  assert.equal(metrics(tasks, 100).late, 1);
});
test("finish change cascades across multiple dependencies, leaves independent rows alone", () => {
  const next = change(tasks, shift(tasks[2], 4, "finish"));
  assert.equal(next[3].start, 104);
  assert.equal(next[4].start, 102);
  assert.equal(next[6].start, 111);
  assert.equal(tasks[6].start, 108);
  assert.ok(project.safeParse({ ...p, tasks: next }).success);
});
test("slack is maintained and overlap is prevented", () => {
  assert.equal(change(tasks, shift(tasks[4], -9, "move"))[4].start, 101);
  assert.equal(change(tasks, shift(tasks[0], -2, "move"))[1].start, 97);
});
test("cycle, missing predecessor and duplicate identifiers rejected", () => {
  for (const id of ["6", "unknown", "0"])
    assert.throws(() => change(tasks, { ...tasks[0], after: [id] }));
  assert.equal(
    project.safeParse({ ...p, tasks: [...tasks, tasks[0]] }).success,
    false,
  );
});
test("start handle preserves end and duration limits", () => {
  const t = tasks[1];
  assert.equal(end(shift(t, -4, "start")), end(t));
  assert.equal(shift(t, 22, "start").days, 1);
  assert.equal(shift(t, 800, "finish").days, 365);
  assert.equal(shift(tasks[6], 3, "finish").days, 1);
});
test("removing a prerequisite unlinks it without deleting successors", () => {
  const list = removeTask(tasks, "1");
  assert.deepEqual(list.find((t) => t.id === "3").after, ["2"]);
  assert.ok(project.safeParse({ ...p, tasks: list }).success);
});
