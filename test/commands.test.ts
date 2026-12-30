import assert from "node:assert/strict";
import test from "node:test";
import type { Plugin } from "@opencode/plugin";
import { COMMANDS, registerCommands, type CommandSpec } from "../src/commands.ts";

interface RecordedCommand {
  name: string;
  description?: string;
  execute: (input: {
    sessionID: never;
    prompt: {
      text: string;
      skills?: Array<{ id: string; mention?: { start: number; end: number; text: string } }>;
      files?: Array<{ uri: string }>;
    };
    delivery: "steer" | "queue";
  }) => Promise<void>;
}

async function commandFixture() {
  const commands: RecordedCommand[] = [];
  const prompts: Array<Record<string, unknown>> = [];
  const context = {
    command: {
      transform: async (callback: (editor: { add(command: RecordedCommand): void }) => void) => {
        callback({ add: (command) => commands.push(command) });
      },
    },
    session: {
      prompt: async (input: Record<string, unknown>) => {
        prompts.push(input);
        return {};
      },
    },
  } as unknown as Pick<Plugin.Context, "command" | "session">;
  await registerCommands(context);
  return { commands, prompts };
}

test("registers the three documented pstack commands", async () => {
  const { commands } = await commandFixture();
  assert.deepEqual(
    commands.map((command) => command.name),
    ["pstack", "pstack-help", "pstack-setup"],
  );
  assert.deepEqual(
    COMMANDS.map((command: CommandSpec) => command.skill),
    ["pstack-poteto-mode", "pstack-poteto-help", "pstack-setup-pstack"],
  );
});

test("commands preserve arguments and attachments while selecting exactly one target skill", async () => {
  const { commands, prompts } = await commandFixture();
  await commands[0].execute({
    sessionID: "ses_test" as never,
    prompt: {
      text: "Fix the flaky test",
      files: [{ uri: "file:///repo/test.ts" }],
      skills: [{ id: "pstack-poteto-mode" }, { id: "existing-skill" }],
    },
    delivery: "queue",
  });
  assert.equal(prompts.length, 1);
  assert.equal(prompts[0].text, "Fix the flaky test");
  assert.equal(prompts[0].delivery, "queue");
  assert.deepEqual(prompts[0].files, [{ uri: "file:///repo/test.ts" }]);
  assert.deepEqual(prompts[0].skills, [{ id: "existing-skill" }, { id: "pstack-poteto-mode" }]);
});

test("nonempty commands retain whitespace and the selected skill's mention", async () => {
  const { commands, prompts } = await commandFixture();
  const text = "   @pstack-poteto-mode check  ";
  const mention = { start: 3, end: 22, text: "@pstack-poteto-mode" };
  const skill = { id: "pstack-poteto-mode", mention };
  await commands[0].execute({
    sessionID: "ses_test" as never,
    prompt: { text, skills: [skill] },
    delivery: "steer",
  });
  assert.equal(prompts[0].text, text);
  assert.deepEqual(prompts[0].skills, [skill]);
});

test("an empty command gets an actionable default prompt", async () => {
  const { commands, prompts } = await commandFixture();
  await commands[1].execute({
    sessionID: "ses_test" as never,
    prompt: { text: "  " },
    delivery: "steer",
  });
  assert.match(String(prompts[0].text), /Introduce pstack/);
  assert.deepEqual(prompts[0].skills, [{ id: "pstack-poteto-help" }]);
});
