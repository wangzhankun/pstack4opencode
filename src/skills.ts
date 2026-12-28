import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Skill, type Plugin } from "@opencode/plugin";
import { autoinvoke, parseMarkdown, requiredString } from "./frontmatter.ts";

const SKILL_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface SkillDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly autoinvoke: boolean;
  readonly path: string;
  readonly content: string;
}

export function skillID(directory: string): string {
  if (!SKILL_ID.test(directory)) {
    throw new Error(`Invalid skill directory name: ${directory}`);
  }
  return `pstack-${directory}`;
}

export async function loadSkills(root: string): Promise<readonly SkillDefinition[]> {
  const source = path.join(root, "skills");
  const entries = await readdir(source, { withFileTypes: true });
  const directories = entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort();

  const skills = await Promise.all(
    directories.map(async (directory): Promise<SkillDefinition> => {
      const file = path.join(source, directory, "SKILL.md");
      const document = parseMarkdown(await readFile(file, "utf8"), file);
      return {
        id: skillID(directory),
        name: requiredString(document.data, "name", file),
        description: requiredString(document.data, "description", file),
        autoinvoke: autoinvoke(document.data, file),
        path: file,
        content: document.body,
      };
    }),
  );

  const ids = new Set<string>();
  for (const skill of skills) {
    if (ids.has(skill.id)) throw new Error(`Duplicate skill ID: ${skill.id}`);
    ids.add(skill.id);
  }
  return skills;
}

export async function registerSkills(
  context: Pick<Plugin.Context, "skill">,
  skills: readonly SkillDefinition[],
): Promise<void> {
  await context.skill.transform((editor) => {
    for (const definition of skills) {
      const existing = editor.get(definition.id);
      if (existing && path.resolve(existing.path) !== path.resolve(definition.path)) {
        // A global or project skill with the same explicit ID is a deliberate override.
        continue;
      }
      const value = {
        id: Skill.ID.make(definition.id),
        name: Skill.Name.make(definition.name),
        description: definition.description,
        autoinvoke: definition.autoinvoke,
        path: Skill.Info.fields.path.make(definition.path),
        content: definition.content,
      };
      if (existing) {
        editor.update(definition.id, (skill) => Object.assign(skill, value));
      } else {
        editor.add(value);
      }
    }
  });
}
