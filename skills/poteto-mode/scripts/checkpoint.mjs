import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

const mode = dirname(import.meta.dirname);
const plugin = dirname(dirname(mode));

function git(...args) {
  const result = spawnSync("git", args, { encoding: "utf8" });
  return result.status === 0 ? result.stdout.trimEnd() : null;
}

function canonical(path) {
  try {
    return realpathSync(path);
  } catch (error) {
    if (error.code !== "ENOENT" || dirname(path) === path) throw error;
    return join(canonical(dirname(path)), basename(path));
  }
}

function create(parent, playbook, scope) {
  const plays = join(mode, "playbooks");
  if (!isAbsolute(parent) || !scope.trim() || !readdirSync(plays).includes(`${playbook}.md`)) {
    throw new Error("Expected an absolute directory, an installed playbook name and a nonempty scope");
  }
  const worktree = git("rev-parse", "--show-toplevel") || process.cwd();
  const storage = canonical(resolve(parent));
  for (let path = storage; path !== dirname(path); path = dirname(path)) {
    if (existsSync(join(path, ".git"))) throw new Error(`Choose persistent storage outside ${path}`);
  }
  const excluded = [worktree, plugin, tmpdir(), join(homedir(), ".cache"), process.env.XDG_CACHE_HOME];
  if (process.platform === "darwin") excluded.push(join(homedir(), "Library/Caches"));
  if (process.platform !== "win32") excluded.push("/tmp", "/var/tmp", "/dev/shm");
  for (const root of excluded.filter(Boolean)) {
    const path = relative(canonical(root), storage);
    if (!isAbsolute(path) && path !== ".." && !path.startsWith(`..${sep}`)) {
      throw new Error(`Choose persistent storage outside ${root}`);
    }
  }

  const record = {
    plugin_version: JSON.parse(readFileSync(join(plugin, "package.json"), "utf8")).version,
    playbook: join(plays, `${playbook}.md`),
    scope,
    merge_policy: playbook === "autopilot-stack" ? "never" : "requires current authorization",
    session_id: process.env.OPENCODE_SESSION_ID || null,
    started_at: new Date().toISOString(),
    worktree,
    branch: git("symbolic-ref", "--short", "-q", "HEAD"),
    head: git("rev-parse", "--verify", "HEAD"),
  };
  const header = readFileSync(join(mode, "../show-me-your-work/references/decision-log-template.tsv"));
  mkdirSync(storage, { recursive: true, mode: 0o700 });
  const run = mkdtempSync(join(storage, "pstack-"));
  const options = { flag: "wx", mode: 0o600, flush: true };
  writeFileSync(join(run, "decisions.tsv"), header, options);
  writeFileSync(join(run, "run.json"), JSON.stringify(record, null, 2) + "\n", options);
  return run;
}

try {
  if (process.argv.length !== 5) throw new Error("Usage: node checkpoint.mjs PARENT PLAYBOOK SCOPE");
  console.log(create(...process.argv.slice(2)));
} catch (error) {
  console.error(`checkpoint: ${error.message}`);
  process.exitCode = 1;
}
