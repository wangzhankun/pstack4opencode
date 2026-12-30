import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import path from "node:path";

try {
  const directory = path.basename(path.dirname(import.meta.dirname));
  const match = /^pstack-([a-z0-9]+(?:-[a-z0-9]+)*)-local$/.exec(directory);
  if (!match) throw new Error("Expected an extension named pstack-<skill>-local.");

  const id = `pstack-${match[1]}`;
  const query = new URLSearchParams({ "location[directory]": process.cwd() });
  const catalog = execFileSync("opencode", ["api", "get", `/api/skill?${query}`], {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  const entries = JSON.parse(catalog).data.filter((skill) => skill.id === id);
  if (entries.length !== 1) throw new Error(`Expected one active ${id} in this project.`);

  const base = realpathSync(entries[0].path);
  const root = path.resolve(path.dirname(base), "../..");
  if (
    base !== path.join(root, "skills", match[1], "SKILL.md") ||
    JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")).name !== "pstack4opencode"
  ) {
    throw new Error(`${id} resolves outside the bundled pstack4opencode skills at ${base}.`);
  }
  console.log(base);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
