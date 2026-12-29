import test from "node:test";
import assert from "node:assert/strict";
import { parseConfig } from "../../libs/enterprise/data/settings.ts";
test("settings only expose provider metadata to the editor", () => {
  const id = "76d96808-eadd-4deb-9b99-7f6de7c01689";
  const input = {
    version: 1,
    selected: id,
    allowed: [],
    settings: [],
    providers: [
      {
        id,
        enabled: true,
        name: "Demo",
        models: ["x"],
        model: "x",
        baseUrl: "https://example.test",
        key: "private",
      },
    ],
  };
  assert.equal(parseConfig(input).providers[0].key, undefined);
  assert.throws(() => parseConfig({ ...input, selected: "invalid" }));
});
