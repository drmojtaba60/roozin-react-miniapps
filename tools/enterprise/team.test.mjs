import test from "node:test";
import assert from "node:assert/strict";
import {
  mapBoards,
  visible,
  mayMove,
} from "../../libs/enterprise/data/team.ts";
const task = {
  id: "e1183fa3-02cd-4211-920e-d35e60c5c6e8",
  data: {
    title: "Review",
    description: "Website",
    priority: "high",
    stage: "review",
    due: null,
    assignee: 2,
  },
};
const [board] = mapBoards([
  {
    id: 1,
    owner: 1,
    manage: false,
    name: "web",
    version: 2,
    members: [{ id: 2, name: "Ali" }],
    tasks: [task],
  },
]);
test("team filters intersect text search and current account", () => {
  assert.deepEqual(visible(board.tasks, true, 2, " web "), [task]);
  assert.deepEqual(visible(board.tasks, true, 3, "Review"), []);
  assert.deepEqual(visible(board.tasks, false, 3, "other"), []);
});
test("move controls follow the assignment or management privilege", () => {
  assert.equal(mayMove(board, task, 3), false);
  assert.ok(mayMove(board, task, 2));
  assert.ok(mayMove({ ...board, manage: true }, task, 3));
});
test("invalid task stage or revision is rejected", () => {
  assert.throws(() => mapBoards([{ ...board, version: 0 }]));
  assert.throws(() =>
    mapBoards([
      {
        ...board,
        tasks: [{ ...task, data: { ...task.data, stage: "unknown" } }],
      },
    ]),
  );
});
