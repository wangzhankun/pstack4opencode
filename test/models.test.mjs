import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { resolveModels } from "../skills/setup-pstack/scripts/check-models.mjs";

const catalog = [
  { providerID: "demo", id: "vendor/model", enabled: true, variants: [{ id: "high" }] },
  { providerID: "demo", id: "other", enabled: true, variants: [] },
  { providerID: "demo", id: "disabled", enabled: false, variants: [] },
];

test("the checker rejects malformed input before contacting OpenCode", () => {
  const cli = fileURLToPath(new URL("../skills/setup-pstack/scripts/check-models.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [cli, import.meta.filename], { encoding: "utf8" });
  assert.ifError(result.error);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /JSON/);
});

test("role preferences preserve inheritance, panel order and provider-qualified variants", () => {
  const choices = resolveModels({
    feature: {},
    refactoring: { model: "demo/vendor/model#high", variant: "high" },
    "arena runners": [{ model: "demo/other" }, {}, { model: "demo/vendor/model", variant: "high" }],
  }, catalog);
  assert.deepEqual(choices, {
    feature: null,
    refactoring: "demo/vendor/model#high",
    "arena runners": ["demo/other", null, "demo/vendor/model#high"],
  });
});

test("invalid preferences cannot silently select another model or variant", () => {
  for (const invalid of [
    null, [], { unknown: {} }, { feature: [] }, { feature: { variant: "high" } },
    { "arena runners": {} }, { "interrogate reviewers": [null] }, { feature: { modle: "demo/other" } },
    { feature: { model: "demo/disabled" } }, { feature: { model: "demo/missing" } },
    { feature: { model: "demo/vendor/model#high", variant: "low" } },
    { "arena cross-judge pool": [{ model: "demo/other#high" }] },
  ]) assert.throws(() => resolveModels(invalid, catalog), Error, JSON.stringify(invalid));
});
