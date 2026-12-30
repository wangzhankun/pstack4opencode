import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

test("each packaged playbook has one complete acceptance scenario", () => {
  const markdown = readFileSync(new URL("./playbooks.md", import.meta.url), "utf8");
  const rows = markdown.split(/\r?\n/).filter((line) => line.startsWith("|")).slice(2);
  const names = rows.map((row) => {
    const cells = row.slice(1, -1).split("|").map((cell) => cell.trim());
    assert.ok(row.endsWith("|") && cells.length === 4 && cells.every(Boolean), `Incomplete scenario: ${row}`);
    return cells[0];
  }).sort();
  assert.equal(names.length, 22);
  assert.equal(new Set(names).size, names.length, "Duplicate playbook scenario");

  const root = path.resolve(import.meta.dirname, "..");
  const directory = "skills/poteto-mode/playbooks/";
  const sources = readdirSync(path.join(root, directory)).filter((name) => name.endsWith(".md"));
  assert.deepEqual(names, sources.sort());

  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const report = execFileSync(npm, ["pack", "--offline", "--ignore-scripts", "--dry-run", "--json"], {
    cwd: root,
    encoding: "utf8",
  });
  const files: { path: string }[] = JSON.parse(report)[0].files;
  const packed = files.map((file) => file.path).filter((file) => file.startsWith(directory) && file.endsWith(".md"));
  assert.deepEqual(packed.sort(), names.map((name) => directory + name));
  for (const file of packed) {
    assert.ok(readFileSync(path.join(root, file), "utf8").trim(), `Empty playbook: ${file}`);
  }
});
