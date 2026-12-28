import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import type { Plugin } from "@opencode/plugin";
import { loadSkills, registerSkills, skillID, type SkillDefinition } from "../src/skills.ts";

async function fixture(t: test.TestContext): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), "pstack-skills-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "skills", "alpha"), { recursive: true });
  await mkdir(path.join(root, "skills", "beta"), { recursive: true });
  await writeFile(
    path.join(root, "skills", "alpha", "SKILL.md"),
    "---\nname: alpha\ndescription: Alpha workflow\nmetadata:\n  opencode/autoinvoke: false\n---\n\nAlpha body\n",
  );
  await writeFile(
    path.join(root, "skills", "beta", "SKILL.md"),
    "---\nname: Beta display\ndescription: Beta workflow\n---\nBeta body\n",
  );
  return root;
}

test("loadSkills registers stable namespaced IDs and absolute source paths", async (t) => {
  const root = await fixture(t);
  const skills = await loadSkills(root);
  assert.equal(skills.length, 2);
  assert.deepEqual(skills.map((skill) => skill.id), ["pstack-alpha", "pstack-beta"]);
  assert.equal(skills[0].name, "alpha");
  assert.equal(skills[0].autoinvoke, false);
  assert.equal(skills[0].content, "\nAlpha body\n");
  assert.equal(skills[1].name, "Beta display");
  assert.equal(skills[1].autoinvoke, true);
  assert.equal(skills[1].content, "Beta body\n");
  assert.ok(path.isAbsolute(skills[0].path));
});

test("loadSkills rejects missing descriptions and unsafe directory IDs", async (t) => {
  const root = await fixture(t);
  await writeFile(path.join(root, "skills", "alpha", "SKILL.md"), "---\nname: alpha\n---\nBody\n");
  await assert.rejects(loadSkills(root), /description must be a non-empty string/);
  assert.throws(() => skillID("Not Safe"), /Invalid skill directory/);
});

test("registerSkills writes every OpenCode Skill.Info field", async () => {
  const registered = new Map<string, Record<string, unknown>>();
  const context = {
    skill: {
      transform: async (callback: (editor: unknown) => void) => {
        callback({
          get(id: string) {
            return registered.get(id);
          },
          add(skill: Record<string, unknown>) {
            registered.set(String(skill.id), { ...skill });
          },
          update(id: string, update: (skill: Record<string, unknown>) => void) {
            const skill = registered.get(id);
            assert.ok(skill, "SkillEditor.update only edits an existing skill");
            update(skill);
          },
        });
      },
    },
  } as unknown as Pick<Plugin.Context, "skill">;
  const definitions: readonly SkillDefinition[] = [
    {
      id: "pstack-alpha",
      name: "alpha",
      description: "Alpha workflow",
      autoinvoke: false,
      path: "/plugin/skills/alpha/SKILL.md",
      content: "Alpha body\n",
    },
  ];
  await registerSkills(context, definitions);
  assert.equal(registered.size, 1);
  assert.deepEqual(registered.get("pstack-alpha"), {
    id: "pstack-alpha",
    name: "alpha",
    description: "Alpha workflow",
    autoinvoke: false,
    path: "/plugin/skills/alpha/SKILL.md",
    content: "Alpha body\n",
  });
});

test("registerSkills preserves a user-owned skill with the same explicit ID", async () => {
  const custom = {
    id: "pstack-alpha",
    name: "Custom alpha",
    description: "Project override",
    autoinvoke: true,
    path: "/project/.opencode/skills/pstack-alpha/SKILL.md",
    content: "Custom body\n",
  };
  const context = {
    skill: {
      transform: async (callback: (editor: unknown) => void) => {
        callback({
          get: () => custom,
          update() {
            assert.fail("The plugin must not overwrite the project skill");
          },
        });
      },
    },
  } as unknown as Pick<Plugin.Context, "skill">;
  await registerSkills(context, [
    {
      id: "pstack-alpha",
      name: "alpha",
      description: "Plugin version",
      autoinvoke: false,
      path: "/plugin/skills/alpha/SKILL.md",
      content: "Plugin body\n",
    },
  ]);
  assert.equal(custom.content, "Custom body\n");
});
