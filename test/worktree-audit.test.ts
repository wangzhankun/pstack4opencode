import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

const script = resolve("skills/poteto-mode/scripts/worktree-audit.sh");

test("worktree audit requires complete PR and session evidence", { skip: process.platform === "win32" && "Requires POSIX Bash" }, async (t) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "worktree-audit-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const bin = join(root, "bin");
  const repo = join(root, "main");
  const tree = join(root, "linked tree");
  mkdirSync(bin);
  const env = { HOME: root, PATH: bin, GIT_CONFIG_NOSYSTEM: "1", TZ: "UTC" };
  const tools = ["bash", "git", "awk", "sed", "grep", "du", "sort", "date", "mktemp", "rm", "cat", "head", "python3"];
  for (const tool of tools) {
    const path = execFileSync("/bin/sh", ["-c", `command -v ${tool}`], { encoding: "utf8" }).trim();
    symlinkSync(path, join(bin, tool));
  }
  function git(...args: string[]) {
    execFileSync("git", args, { cwd: root, env });
  }
  git("init", "-q", "-b", "main", repo);
  git("-C", repo, "-c", "user.name=Test", "-c", "user.email=test@example.org", "commit", "-qm", "base", "--allow-empty");
  git("-C", repo, "worktree", "add", "-q", "-b", "topic", tree);

  const old = { directory: join(tree, "src"), updated: Date.UTC(2020, 0, 1) };
  const open = { number: 3, state: "OPEN", headRefName: "topic" };
  function fixture(tool: string, data: unknown, failed = false) {
    const file = join(bin, tool);
    rmSync(file, { force: true });
    if (data === null) return;
    writeFileSync(`${file}.json`, typeof data === "string" ? data : JSON.stringify(data));
    writeFileSync(file, `#!/bin/sh\ncat "$0.json"\nexit ${failed ? 1 : 0}\n`, { mode: 0o755 });
  }
  function audit(sessions: unknown = [old], prs: unknown = [], fail?: string) {
    fixture("opencode", sessions, fail === "opencode");
    fixture("gh", prs, fail === "gh");
    const output = execFileSync(script, ["-b", "main", repo], { env, encoding: "utf8", stdio: "pipe" });
    const [base, header, row] = output.trimEnd().split("\n");
    assert.equal(base, "# base: main");
    assert.equal(header, "SIZE\tAGE\tMERGED\tDIRTY\tREMOTE\tPR\tLAST_CHAT\tBUCKET\tWORKTREE");
    const [, , merged, dirty, , pr, last, bucket, path] = row.split("\t");
    assert.equal(path, tree);
    assert.equal(merged, "YES");
    assert.equal(dirty, "clean");
    return { pr, last, bucket };
  }

  await t.test("a complete empty PR list and an old nested session permit safe", () => {
    assert.deepEqual(audit(), { pr: "-", last: "2020-01-01", bucket: "safe" });
  });
  await t.test("the newest session wins", () => {
    assert.equal(audit([{ directory: tree, updated: Date.now() }, old]).bucket, "verify-recent-chat");
  });
  await t.test("Origin can confirm a merged PR without gh", () => {
    fixture("origin", [{ number: 5, status: "merged", headRef: "topic" }]);
    const result = audit([old], null);
    fixture("origin", null);
    assert.equal(result.pr, "#5/merged");
    assert.equal(result.bucket, "safe");
  });
  await t.test("an empty gh response cannot clear a truncated Origin list", () => {
    fixture("origin", Array(1000).fill({ number: 5, status: "merged", headRef: "topic" }));
    const result = audit();
    fixture("origin", null);
    assert.equal(result.bucket, "review");
  });
  await t.test("an open PR holds the branch even with a closed PR and no session", () => {
    const result = audit([], [{ ...open, number: 4, state: "CLOSED" }, open]);
    assert.equal(result.pr, "#3/open");
    assert.equal(result.bucket, "hold-open-pr");
  });
  for (const [name, data] of Object.entries({
    missing: null,
    empty: [],
    unrelated: [{ ...old, directory: `${tree}-other` }],
    malformed: "[",
    invalid: [old, { ...old, updated: null }],
    zero: [{ ...old, updated: 0 }],
    capped: Array(1000).fill(old),
  })) {
    await t.test(`${name} session history requires review`, () => {
      const result = audit(data);
      assert.equal(result.bucket, "review");
      assert.equal(result.last, "-");
    });
  }
  for (const [name, data] of Object.entries({
    missing: null,
    malformed: "[",
    invalid: [{ ...open, state: "UNKNOWN" }],
    capped: Array(1000).fill({ ...open, headRefName: "elsewhere" }),
  })) {
    await t.test(`${name} PR history requires review`, () => {
      const result = audit([old], data);
      assert.equal(result.bucket, "review");
      assert.equal(result.pr, "unknown");
    });
  }
  for (const tool of ["gh", "opencode"]) {
    await t.test(`failed ${tool} cannot supply valid evidence`, () => {
      assert.equal(audit([old], [], tool).bucket, "review");
    });
  }
  await t.test("missing Python requires review", () => {
    rmSync(join(bin, "python3"));
    assert.equal(audit().bucket, "review");
  });
});
