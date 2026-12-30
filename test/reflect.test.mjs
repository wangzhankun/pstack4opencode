import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { autoinvoke, parseMarkdown } from "../src/frontmatter.ts";

const plugin = path.resolve(import.meta.dirname, "..");
const template = path.join(plugin, "skills/reflect/assets/extension");
const id = "pstack-poteto-mode";
const rule = "Run the project's packaging check before a release.";

function extension(t, scope) {
  const home = mkdtempSync(path.join(tmpdir(), "pstack reflect #"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const project = path.join(home, "project");
  mkdirSync(project);
  const config = scope === "project" ? path.join(project, ".opencode") : path.join(home, "config/opencode");
  const dir = path.join(config, "skills", `${id}-local`);
  cpSync(template, dir, { recursive: true });
  const source = path.join(dir, "SKILL.md.in");
  const text = readFileSync(source, "utf8").replaceAll("<skill>", "poteto-mode").replace("<instructions>", rule);
  writeFileSync(path.join(dir, "SKILL.md"), text);
  rmSync(source);
  return { dir, project, home };
}

test("Reflect creates an explicit local skill that loads the original by ID", (t) => {
  const { dir } = extension(t, "personal");
  const file = path.join(dir, "SKILL.md");
  const { data, body } = parseMarkdown(readFileSync(file, "utf8"), file);
  assert.equal(data.name, path.basename(dir));
  assert.equal(autoinvoke(data, file), false);
  assert.match(data.description, /@pstack-poteto-mode-local/);
  assert.match(body, /`pstack-poteto-mode`/);
  assert.ok(body.includes(rule));
  assert.ok(existsSync(path.join(dir, "scripts/base.mjs")));
  assert.equal(existsSync(path.join(template, "SKILL.md")), false);
});

test("the local skill follows plugin updates and rejects missing or shadowed bases", {
  skip: process.platform === "win32",
}, (t) => {
  const { dir, project, home } = extension(t, "project");
  writeFileSync(path.join(home, "opencode"), `#!/usr/bin/env node
const assert = require("node:assert/strict");
const [api, method, route] = process.argv.slice(2);
assert.deepEqual([api, method], ["api", "get"]);
const url = new URL(route, "http://localhost");
assert.equal(url.pathname, "/api/skill");
assert.equal(url.searchParams.get("location[directory]"), process.cwd());
console.log(process.env.CATALOG);
`, { mode: 0o755 });
  function lookup(data, status = 0) {
    const result = spawnSync(process.execPath, [path.join(dir, "scripts/base.mjs")], {
      cwd: project,
      encoding: "utf8",
      env: { ...process.env, PATH: home + path.delimiter + process.env.PATH, CATALOG: JSON.stringify({ data }) },
    });
    assert.ifError(result.error);
    assert.equal(result.status, status, result.stderr);
    return result.stdout.trim();
  }
  const base = path.join(plugin, "skills/poteto-mode/SKILL.md");
  const active = { id, path: base };
  const local = { id: `${id}-local`, path: path.join(dir, "SKILL.md") };
  const resolved = lookup([local, active]);
  assert.equal(resolved, realpathSync(base));
  for (const file of ["worker.md", "../unslop/SKILL.md", "../../agents/poteto-agent.md", "../../OPENCODE.md"])
    assert.ok(existsSync(path.resolve(path.dirname(resolved), file)), file);

  const next = path.join(home, "updated");
  const updated = path.join(next, "skills/poteto-mode/SKILL.md");
  cpSync(base, updated);
  cpSync(path.join(plugin, "package.json"), path.join(next, "package.json"));
  assert.equal(lookup([local, { id, path: updated }]), realpathSync(updated));
  assert.equal(lookup([local], 1), "");
  const override = path.join(project, ".opencode/skills", id, "SKILL.md");
  cpSync(base, override);
  assert.equal(lookup([local, { id, path: override }], 1), "");
  assert.ok(readFileSync(local.path, "utf8").includes(rule));
});
