import { readdir, readFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadAgents } from "../src/agents.ts";
import { COMMANDS } from "../src/commands.ts";
import { loadSkills } from "../src/skills.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const skills = await loadSkills(root);
const agents = await loadAgents(root);
const failures: string[] = [];

function check(condition: unknown, message: string): void {
  if (!condition) failures.push(message);
}

async function markdownFiles(directory: string): Promise<string[]> {
  const result: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...(await markdownFiles(file)));
    if (entry.isFile() && entry.name.endsWith(".md")) result.push(file);
  }
  return result;
}

check(!existsSync(path.join(root, "upstream-review.json")), "Resolve upstream-review.json before merging. See UPSTREAM.md");
check(skills.length === 60, `Expected 60 skills, found ${skills.length}`);
check(agents.length === 2, `Expected 2 agents, found ${agents.length}`);
const playbooks = await readdir(path.join(root, "skills", "poteto-mode", "playbooks"));
check(playbooks.filter((file) => file.endsWith(".md")).length === 22, "Expected 22 poteto-mode playbooks");

const ids = new Set(skills.map((skill) => skill.id));
check(ids.size === skills.length, "Skill IDs must be unique");
for (const skill of skills) {
  const directory = path.basename(path.dirname(skill.path));
  check(skill.name === directory, `${skill.path}: name must match its directory`);
  check(skill.content.trim().length > 0, `${skill.path}: body must not be empty`);
  if (skill.id === "pstack-setup-pstack") {
    check(skill.autoinvoke, "setup-pstack should remain discoverable");
  } else {
    check(!skill.autoinvoke, `${skill.id}: imported skills should remain explicit-only`);
  }
}
for (const command of COMMANDS) {
  check(ids.has(command.skill), `${command.name}: missing target skill ${command.skill}`);
}
check(new Set(COMMANDS.map((command) => command.name)).size === COMMANDS.length, "Command names must be unique");

const documents = [
  ...(await markdownFiles(path.join(root, "skills"))),
  ...(await markdownFiles(path.join(root, "agents"))),
  path.join(root, "OPENCODE.md"),
];
const linkPattern = /!?\[[^\]]*\]\(\s*(?:<([^>]+)>|([^\s)]+))(?:\s+["'][^"']*["'])?\s*\)/g;
for (const file of documents) {
  const text = await readFile(file, "utf8");
  const relative = path.relative(root, file);
  check(!/\$pstack:|CODEX\.md|~\/\.codex|\.codex-plugin|agents\/openai\.yaml/.test(text), `${relative}: legacy Codex reference remains`);
  for (const match of text.matchAll(/@pstack-([a-z0-9]+(?:-[a-z0-9]+)*)/g)) {
    check(ids.has(`pstack-${match[1]}`), `${relative}: unknown skill reference @pstack-${match[1]}`);
  }
  for (const match of text.matchAll(linkPattern)) {
    let target = match[1] ?? match[2];
    if (!target || target.startsWith("#")) continue;
    target = target.split("#", 1)[0];
    if (!target || target.startsWith("/") || target.startsWith("//") || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
    try {
      await stat(path.resolve(path.dirname(file), target));
    } catch {
      failures.push(`${relative}: broken relative link ${match[0]}`);
    }
  }
}

for (const executable of [
  "skills/poteto-mode/scripts/watch-pr/watch-pr",
  "skills/poteto-mode/scripts/worktree-audit.sh",
  "skills/show-me-your-work/scripts/log.sh",
  "skills/statechart/scripts/statechart",
]) {
  try {
    const info = await stat(path.join(root, executable));
    check(info.isFile(), `${executable}: expected a file`);
    if (process.platform !== "win32") check((info.mode & 0o111) !== 0, `${executable}: executable bit was lost`);
  } catch {
    failures.push(`${executable}: required executable is missing`);
  }
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`FAIL ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`Validated ${skills.length} skills, ${playbooks.length} playbooks, ${agents.length} agents, and ${COMMANDS.length} commands.`);
  console.log(`Checked ${documents.length} Markdown documents for local links and legacy Codex references.`);
}
