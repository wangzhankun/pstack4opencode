import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

test("each playbook has one complete acceptance scenario", () => {
  const markdown = readFileSync(new URL("./playbooks.md", import.meta.url), "utf8");
  const rows = markdown.split(/\r?\n/).filter((line) => line.startsWith("|")).slice(2);
  const names = rows.map((row) => {
    const cells = row.slice(1, -1).split("|").map((cell) => cell.trim());
    assert.ok(row.endsWith("|") && cells.length === 4 && cells.every(Boolean), `Incomplete scenario: ${row}`);
    return cells[0];
  }).sort();
  assert.equal(names.length, 22);
  assert.equal(new Set(names).size, names.length, "Duplicate playbook scenario");

  const sources = readdirSync("skills/poteto-mode/playbooks").filter((name) => name.endsWith(".md"));
  assert.deepEqual(names, sources.sort());
});
