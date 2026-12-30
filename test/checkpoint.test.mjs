import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const mode = fileURLToPath(new URL("../skills/poteto-mode/", import.meta.url));
const cli = join(mode, "scripts/checkpoint.mjs");
const log = join(mode, "../show-me-your-work/scripts/log.sh");
const scope = "Verify import #17. No publishing. Stop on errors.";

function fixture(t) {
  const home = realpathSync(mkdtempSync(join(homedir(), ".pstack-test-")));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const cwd = join(home, "checkout");
  const parent = join(home, "private runs");
  mkdirSync(cwd);
  const options = { cwd, encoding: "utf8", env: { ...process.env, HOME: home, OPENCODE_SESSION_ID: "ses_first" } };
  const git = (...args) => execFileSync("git", args, options).trim();
  const create = (playbook) => execFileSync(process.execPath, [cli, parent, playbook, scope], options).trim();
  return { cwd, parent, options, git, create };
}

test("a lost session and checkout leave enough evidence for a fresh stack pickup", (t) => {
  const { cwd, parent, git, create } = fixture(t);
  git("init", "-q", "-b", "import");
  git("-c", "user.name=Test", "-c", "user.email=test@example.org", "commit", "--allow-empty", "-qm", "baseline");
  const head = git("rev-parse", "HEAD");
  const run = create("autopilot-stack");
  const trail = join(run, "decisions.tsv");
  const metadata = join(run, "run.json");
  const original = readFileSync(metadata, "utf8");
  const timestamp = new Date().toISOString();
  appendFileSync(trail, `${timestamp}\tverify\tChecked import\tBefore handoff\t${head}\thold, next check CI\n`);
  rmSync(cwd, { recursive: true });

  assert.equal(realpathSync(join(run, "..")), parent);
  if (process.platform !== "win32") {
    assert.equal(statSync(run).mode & 0o777, 0o700);
    for (const file of [metadata, trail]) assert.equal(statSync(file).mode & 0o777, 0o600);
  }
  const saved = JSON.parse(readFileSync(metadata, "utf8"));
  assert.equal(saved.plugin_version, JSON.parse(readFileSync(new URL("../package.json", import.meta.url))).version);
  assert.equal(saved.playbook, join(mode, "playbooks/autopilot-stack.md"));
  assert.equal(saved.scope, scope);
  assert.equal(saved.merge_policy, "never");
  assert.equal(saved.session_id, "ses_first");
  assert.equal(resolve(saved.worktree), cwd);
  assert.equal(saved.branch, "import");
  assert.equal(saved.head, head);
  const previous = readFileSync(trail, "utf8");
  assert.match(previous, /^ts\tphase\tdecision\twhy\tevidence\tresult\r?\n/);
  assert.ok(previous.endsWith(`\t${saved.head}\thold, next check CI\n`));
  if (process.platform === "win32") return;
  execFileSync("bash", [log, trail, "start", `${timestamp} to ${timestamp}`, "Lost session", "ses_second", "hold"]);
  const recovered = readFileSync(trail, "utf8");
  assert.ok(recovered.startsWith(previous));
  assert.match(recovered.slice(previous.length), /\tstart\t.*\tLost session\tses_second\thold\n$/);
  assert.equal(readFileSync(metadata, "utf8"), original);
});

test("runs stay separate without Git or an OpenCode session", (t) => {
  const { cwd, options, create } = fixture(t);
  delete options.env.OPENCODE_SESSION_ID;
  options.env.PATH = "";
  const first = create("autonomous-run");
  const second = create("autonomous-run");
  assert.notEqual(first, second);
  const saved = JSON.parse(readFileSync(join(first, "run.json")));
  assert.equal(saved.merge_policy, "requires current authorization");
  assert.equal(saved.worktree, cwd);
  assert.equal(saved.branch, null);
  assert.equal(saved.head, null);
  assert.equal(saved.session_id, null);
});

test("invalid input and unsafe storage fail before creating files", (t) => {
  const { cwd, parent, options, git } = fixture(t);
  git("init", "-q");
  const alias = join(options.env.HOME, "alias");
  symlinkSync(cwd, alias, "junction");
  options.cwd = join(cwd, "subdir");
  mkdirSync(options.cwd);
  options.env.XDG_CACHE_HOME = join(options.env.HOME, "cache");
  for (const args of [
    [parent, "../SKILL", scope], [parent, "unknown", scope], [parent, "feature", " "],
    [join(cwd, "runs"), "feature", scope], [join(alias, "runs"), "feature", scope],
    [join(options.env.XDG_CACHE_HOME, "runs"), "feature", scope],
    [join(tmpdir(), `pstack-unsafe-${process.pid}`), "feature", scope],
  ]) {
    const result = spawnSync(process.execPath, [cli, ...args], options);
    assert.ifError(result.error);
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, /^checkpoint: (Expected|Choose persistent storage)/);
    assert.equal(result.stdout, "");
    assert.equal(existsSync(args[0]), false);
  }
});
