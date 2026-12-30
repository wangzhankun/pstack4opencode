import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { promisify } from "node:util";
import test from "node:test";

const execute = promisify(execFile);

test("npm package contains runtime resources but no nested node_modules", async () => {
  const npm = process.env.npm_execpath;
  const args = ["pack", "--offline", "--ignore-scripts", "--dry-run", "--json"];
  const { stdout } = await execute(npm ? process.execPath : "npm", npm ? [npm, ...args] : args, {
    cwd: process.cwd(),
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  const report = JSON.parse(stdout)[0];
  const files = report.files as Array<{ path: string; mode: number }>;
  const paths = new Set(files.map((file) => file.path));
  assert.ok(paths.has("src/index.ts"));
  assert.ok(paths.has("OPENCODE.md"));
  for (const file of [
    "docs/guide/README.md",
    "docs/harness/claude-code.md",
    "docs/guide/zh/README.md",
    "automations/benny/FOR_AGENTS.md",
    "automations/benny/skills/setup-benny/SKILL.md",
    "skills/poteto-mode/scripts/checkpoint.mjs",
    "skills/reflect/assets/extension/scripts/base.mjs",
    "upstream.json",
  ]) assert.ok(paths.has(file), `Missing packaged resource: ${file}`);
  const directory = "skills/poteto-mode/playbooks/";
  const expected = readdirSync(directory).filter(name => name.endsWith(".md")).map(name => directory + name);
  assert.deepEqual([...paths].filter(name => name.startsWith(directory) && name.endsWith(".md")).sort(), expected.sort());
  for (const file of expected) assert.ok(readFileSync(file, "utf8").trim(), `Empty playbook: ${file}`);
  assert.ok(paths.has("skills/statechart/scripts/statechart"));
  assert.ok(paths.has("skills/statechart/scripts/register.mjs"));
  assert.ok(paths.has("skills/statechart/scripts/statechart.mjs"));
  assert.ok(paths.has("skills/setup-pstack/scripts/check-models.mjs"));
  assert.ok(paths.has("agents/poteto-agent.md"));
  assert.equal(files.some((file) => file.path.split("/").includes("node_modules")), false);
  if (process.platform !== "win32") {
    const launcher = files.find((file) => file.path === "skills/statechart/scripts/statechart");
    assert.ok(launcher && (launcher.mode & 0o111) !== 0, "package must preserve executable bits");
  }
});
