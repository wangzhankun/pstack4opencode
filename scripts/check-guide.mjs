import { globSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { COMMANDS } from "../src/commands.ts";

const commands = new Set(COMMANDS.map(({ name }) => `/${name}`));

function prose(text) {
  return text.replace(/^ {0,3}(`{3,}|~{3,}).*\n[\s\S]*?^ {0,3}\1\s*$/gm, "");
}

function anchors(text) {
  const ids = new Set();
  for (const [, heading] of prose(text).matchAll(/^#{1,6}\s+(.+)$/gm)) {
    const slug = heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M} _-]/gu, "").replaceAll(" ", "-");
    let id = slug;
    for (let n = 1; ids.has(id); n++) id = `${slug}-${n}`;
    ids.add(id);
  }
  return ids;
}

function checkReadme(text, counts, errors) {
  const listed = new Set(Array.from(text.matchAll(/^\|\s*命令\s*\|\s*`([^`]+)`/gm), (m) => m[1]));
  for (const command of commands) {
    if (!listed.has(command)) errors.push(`README.md: missing command ${command}`);
  }
  for (const command of listed) {
    if (!commands.has(command)) errors.push(`README.md: unknown command ${command}`);
  }
  for (const [label, count, required = true] of counts) {
    const claims = [...text.matchAll(new RegExp(`(\\d+)\\s*个\\s*(?:${label})`, "gi"))];
    if (required && !claims.length) errors.push(`README.md: missing count for ${label}`);
    for (const [claim, number] of claims) {
      if (Number(number) !== count) errors.push(`README.md: ${claim}, expected ${count}`);
    }
  }
}

function checkLinks(root, file, text, errors) {
  const targets = new Set();
  const links = /\[[^\]\n]*\]\(\s*(?:<([^>]+)>|([^\s)]+))(?:\s+["'][^"']*["'])?\s*\)/g;
  for (const [, quoted, plain] of prose(text).matchAll(links)) {
    const href = quoted ?? plain;
    if (/^(?:[a-z][\w+.-]*:|\/\/)/i.test(href)) continue;
    if (file === join("docs/guide/01-setup.md") && href === "../harness/claude-code.md") continue;
    const [path, fragment] = href.split("#");
    const target = path ? resolve(root, dirname(file), decodeURIComponent(path.split("?")[0])) : join(root, file);
    const local = relative(root, target);
    const info = local.startsWith("..") ? null : statSync(target, { throwIfNoEntry: false });
    if (!info) {
      errors.push(`${file}: broken link ${href}`);
      continue;
    }
    targets.add(local);
    if (fragment && info.isFile() && target.endsWith(".md")) {
      const ids = anchors(readFileSync(target, "utf8"));
      if (!ids.has(decodeURIComponent(fragment))) errors.push(`${file}: broken anchor ${href}`);
    }
  }
  return targets;
}

export function checkGuide(root) {
  const files = (pattern) => globSync(pattern, { cwd: root });
  const read = (path) => readFileSync(join(root, path), "utf8");
  const errors = [];
  const skills = new Set(files("skills/*/SKILL.md").map((file) => `@pstack-${basename(dirname(file))}`));
  checkReadme(read("README.md"), [
    ["技能", skills.size],
    ["任务流程|playbooks?|工作流场景", files("skills/poteto-mode/playbooks/*.md").length],
    ["(?:子代理)?角色", files("agents/*.md").length],
    ["命令", commands.size, false],
  ], errors);

  const originals = files("docs/guide/*.md");
  const localized = files("docs/guide/zh/**/*.md");
  const index = join("docs/guide/zh/README.md");
  const help = join("skills/poteto-help/SKILL.md");
  const adapted = ["README.md", "OPENCODE.md", "UPSTREAM.md", ...localized, ...files("skills/poteto-help/**/*.md")];
  for (const file of [...originals, ...adapted]) {
    const text = read(file);
    if (adapted.includes(file)) {
      for (const [id] of text.matchAll(/@pstack-[a-z0-9]+(?:-[a-z0-9]+)*/g)) {
        if (!skills.has(id) && !skills.has(id.replace(/-local$/, ""))) errors.push(`${file}: unknown skill ${id}`);
      }
      for (const [, command] of text.matchAll(/(?:^|[`\s])(\/pstack(?:-[\w-]+)*)\b/gm)) {
        if (!commands.has(command)) errors.push(`${file}: unknown command ${command}`);
      }
    }
    const targets = checkLinks(root, file, text, errors);
    if ((file === "README.md" || file === help) && !targets.has(index)) errors.push(`${file}: missing link to ${index}`);
    if (file === index) {
      for (const source of originals) {
        const chapter = join(dirname(index), basename(source));
        if (chapter !== index && !targets.has(chapter)) errors.push(`${index}: missing link to ${chapter}`);
      }
    }
  }
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const errors = checkGuide(join(import.meta.dirname, ".."));
  for (const error of errors) console.error(`FAIL ${error}`);
  if (errors.length) process.exitCode = 1;
  else console.log("Validated guide chapters, local links, anchors, OpenCode examples and README inventory.");
}
