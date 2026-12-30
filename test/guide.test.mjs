import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { checkGuide } from "../scripts/check-guide.mjs";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "pstack-guide-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function write(path, text = "") {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  const readme = [
    "1 个技能、1 个任务流程和 1 个子代理角色",
    "| 命令 | `/pstack` | 路由 |",
    "| 命令 | `/pstack-help` | 帮助 |",
    "| 命令 | `/pstack-setup` | 设置 |",
    "[指南](docs/guide/zh/README.md)",
  ].join("\n");
  write("README.md", readme);
  write("OPENCODE.md", "## Session history");
  write("UPSTREAM.md");
  write("agents/worker.md");
  write("skills/poteto-mode/playbooks/feature.md");
  write("skills/poteto-help/SKILL.md", "[指南](../../docs/guide/zh/README.md)");
  write("docs/guide/README.md", "[Start](01-setup.md)");
  write("docs/guide/01-setup.md", "[Adapter](../harness/claude-code.md)\n![Guide](images/a.jpg)");
  write("docs/harness/claude-code.md", "[OpenCode](../../OPENCODE.md)");
  write("docs/guide/images/a.jpg");
  write("docs/guide/zh/README.md", "[安装](01-setup.md#安装)\n[历史](../../../OPENCODE.md#session-history)");
  write("docs/guide/zh/01-setup.md", "## 安装\n[返回](README.md)\n```text\n[example](missing.md)\n```");
  return { write, readme, check: () => checkGuide(root).join("\n") };
}

test("checks the installed guide and README against the plugin", () => {
  assert.deepEqual(checkGuide(join(import.meta.dirname, "..")), []);
});

test("accepts Chinese anchors and checks the original setup chapter's adapter link", (t) => {
  const { write, check } = fixture(t);
  assert.equal(check(), "");
  write("docs/guide/01-setup.md", "[Adapter](../harness/missing.md)");
  assert.match(check(), /missing\.md/);
});

test("reports broken images, chapters and fragments across the guide, help and README", (t) => {
  const { write, readme, check } = fixture(t);
  write("docs/guide/02-more.md", "![Guide](images/lost.jpg)");
  write("docs/guide/zh/01-setup.md", "## 改名\n[旧标题](#不存在)\n```md\n## 安装\n```");
  write("skills/poteto-help/references/recipes.md", "[Gone](missing.md)");
  write("README.md", `${readme}\n[History](OPENCODE.md#wrong)`);
  const errors = check();
  for (const target of ["lost.jpg", "02-more.md", "#安装", "#不存在", "missing.md", "#wrong"]) {
    assert.ok(errors.includes(target), errors);
  }
});

test("keeps translated chapters discoverable from the index and help", (t) => {
  const { write, check } = fixture(t);
  write("docs/guide/zh/README.md", "# 目录");
  write("skills/poteto-help/SKILL.md", "# Help");
  const errors = check();
  assert.match(errors, /01-setup\.md/);
  assert.match(errors, /SKILL\.md.*README\.md/);
});

test("catches missing commands, stale counts and unknown skill and command examples", (t) => {
  const { write, readme, check } = fixture(t);
  write("README.md", readme.replace("/pstack-setup", "/pstack-bad") + "\n9 个技能、8 个 playbooks、7 个角色和 6 个命令");
  write("docs/guide/zh/01-setup.md", "## 安装\n```text\n/pstack-oops\n@pstack-missing\n```");
  const errors = check();
  for (const target of ["/pstack-setup", "/pstack-bad", "9 个技能", "8 个 playbooks", "7 个角色", "6 个命令", "/pstack-oops", "@pstack-missing"]) {
    assert.ok(errors.includes(target), errors);
  }
});
