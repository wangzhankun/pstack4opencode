import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { basename, join } from "node:path";
import test from "node:test";

test("watch-pr --help works with read-only scripts and no local install", (t) => {
  const scripts = mkdtempSync(join(import.meta.dirname, "watch-pr-"));
  t.after(() => {
    chmodSync(scripts, 0o755);
    rmSync(scripts, { recursive: true, force: true });
  });
  cpSync(join(import.meta.dirname, "../skills/poteto-mode/scripts"), scripts, {
    recursive: true,
    filter: (path) => basename(path) !== "node_modules",
  });
  chmodSync(scripts, 0o555);

  const runtime = spawnSync("bun", ["--version"]).error ? process.execPath : "bun";
  const result = spawnSync(runtime, [join(scripts, "watch-pr/watch-pr"), "--help"], { encoding: "utf8" });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Usage: watch-pr/);
  assert.equal(existsSync(join(scripts, "node_modules")), false);
});
