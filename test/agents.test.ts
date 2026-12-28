import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import type { Plugin } from "@opencode/plugin";
import { loadAgents, registerAgents } from "../src/agents.ts";

test("loadAgents supports role files with and without frontmatter", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "pstack-agents-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "agents"));
  await writeFile(path.join(root, "agents", "poteto-agent.md"), "# Worker\n\nFollow the scoped brief.\n");
  await writeFile(
    path.join(root, "agents", "comment-sicko.md"),
    "---\nname: comment-sicko\ndescription: Hate useless comments\n---\n# Reviewer\n\nReport only.\n",
  );

  const agents = await loadAgents(root);
  assert.deepEqual(agents.map((agent) => agent.id), ["pstack-comment-sicko", "pstack-poteto-agent"]);
  assert.equal(agents[0].description, "Hate useless comments");
  assert.equal(agents[0].system, "# Reviewer\n\nReport only.");
  assert.match(agents[1].description, /bounded pstack workflow/);
});

test("registerAgents creates inheriting subagents without a model override", async () => {
  const registered = new Map<string, Record<string, unknown>>();
  const context = {
    agent: {
      transform: async (callback: (editor: unknown) => void) => {
        callback({
          get(id: string) {
            return registered.get(id);
          },
          update(id: string, update: (agent: Record<string, unknown>) => void) {
            const agent = registered.get(id) ?? { id };
            update(agent);
            registered.set(id, agent);
          },
        });
      },
    },
  } as unknown as Pick<Plugin.Context, "agent">;
  await registerAgents(context, [
    {
      id: "pstack-poteto-agent",
      name: "poteto-agent",
      description: "Bounded worker",
      system: "Follow the brief.",
    },
  ]);
  const agent = registered.get("pstack-poteto-agent");
  assert.equal(agent?.mode, "subagent");
  assert.equal(agent?.system, "Follow the brief.");
  assert.equal(agent?.model, undefined);
});

test("registerAgents preserves a user-defined role with the same ID", async () => {
  const custom = { id: "pstack-poteto-agent", system: "Custom instructions" };
  const context = {
    agent: {
      transform: async (callback: (editor: unknown) => void) => callback({
        get: () => custom,
        update() {
          assert.fail("The plugin must not overwrite a custom agent");
        },
      }),
    },
  } as unknown as Pick<Plugin.Context, "agent">;
  await registerAgents(context, [
    {
      id: "pstack-poteto-agent",
      name: "poteto-agent",
      description: "Plugin role",
      system: "Plugin instructions",
    },
  ]);
  assert.equal(custom.system, "Custom instructions");
});
