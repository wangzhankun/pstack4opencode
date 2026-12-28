import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import test from "node:test";

const execute = promisify(execFile);

test("npm package contains runtime resources but no nested node_modules", async () => {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const { stdout } = await execute(npm, ["pack", "--dry-run", "--json"], {
    cwd: process.cwd(),
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  const report = JSON.parse(stdout)[0];
  const files = report.files as Array<{ path: string; mode: number }>;
  const paths = new Set(files.map((file) => file.path));
  assert.ok(paths.has("src/index.ts"));
  assert.ok(paths.has("OPENCODE.md"));
  assert.ok(paths.has("skills/poteto-mode/playbooks/bug-fix.md"));
  assert.ok(paths.has("skills/statechart/scripts/statechart"));
  assert.ok(paths.has("agents/poteto-agent.md"));
  assert.equal(files.some((file) => file.path.split("/").includes("node_modules")), false);
  const launcher = files.find((file) => file.path === "skills/statechart/scripts/statechart");
  assert.ok(launcher && (launcher.mode & 0o111) !== 0, "package must preserve executable bits");
});
