import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import type { Plugin } from "@opencode/plugin";
import { createPlugin } from "../src/index.ts";

test("plugin setup loads and registers package resources as one unit", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "pstack-plugin-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "skills", "example"), { recursive: true });
  await mkdir(path.join(root, "agents"));
  await writeFile(
    path.join(root, "skills", "example", "SKILL.md"),
    "---\nname: example\ndescription: Example workflow\n---\nExample body\n",
  );
  await writeFile(path.join(root, "agents", "poteto-agent.md"), "Follow the scoped brief.\n");

  const skills = new Map<string, Record<string, unknown>>();
  const agents = new Map<string, Record<string, unknown>>();
  const commands: string[] = [];
  const context = {
    skill: {
      transform: async (callback: (editor: unknown) => void) => callback({
        get(id: string) {
          return skills.get(id);
        },
        add(value: Record<string, unknown>) {
          skills.set(String(value.id), { ...value });
        },
        update(id: string, update: (value: Record<string, unknown>) => void) {
          const value = skills.get(id);
          assert.ok(value, "SkillEditor.update only edits an existing skill");
          update(value);
        },
      }),
    },
    agent: {
      transform: async (callback: (editor: unknown) => void) => callback({
        get(id: string) {
          return agents.get(id);
        },
        update(id: string, update: (value: Record<string, unknown>) => void) {
          const value = agents.get(id) ?? { id };
          update(value);
          agents.set(id, value);
        },
      }),
    },
    command: {
      transform: async (callback: (editor: unknown) => void) => callback({
        add(command: { name: string }) {
          commands.push(command.name);
        },
      }),
    },
    session: {
      prompt: async () => ({}),
    },
  } as unknown as Plugin.Context;

  const plugin = createPlugin(root);
  assert.equal(plugin.id, "pstack");
  await plugin.setup(context);
  assert.equal(skills.get("pstack-example")?.content, "Example body\n");
  assert.equal(agents.get("pstack-poteto-agent")?.mode, "subagent");
  assert.deepEqual(commands, ["pstack", "pstack-help", "pstack-setup"]);
});
