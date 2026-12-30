import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

test("statechart installed in node_modules renders a Lean proof with a user view", (t) => {
  const cwd = mkdtempSync(path.join(tmpdir(), "statechart #install-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const scripts = path.join(cwd, "node_modules/pstack4opencode/skills/statechart/scripts");
  cpSync(new URL("../skills/statechart/scripts/", import.meta.url), scripts, {
    recursive: true,
    filter: (file) => path.basename(file) !== "node_modules",
  });
  writeFileSync(path.join(cwd, "view.mjs"), 'export const title = "Even doubles";');
  const [file, ...args] =
    process.platform === "win32"
      ? [process.execPath, "--disable-warning=ExperimentalWarning", path.join(scripts, "statechart.mjs")]
      : [path.join(scripts, "statechart")];
  const result = spawnSync(file, [...args, "Clean.lean", "Clean.main", "--view", "view.mjs"], {
    cwd,
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: path.dirname(process.execPath) + path.delimiter + process.env.PATH,
      STATECHART_LEAN_REPLAY: path.join(scripts, "test/lean-corpus/Clean"),
    },
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Clean\.main/);
  const proof = readFileSync(path.join(cwd, "main-proof/proof.mmd"), "utf8");
  assert.match(proof, /title: "Even doubles"/);
});
