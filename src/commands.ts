import { Skill, type Plugin } from "@opencode/plugin";

export interface CommandSpec {
  readonly name: string;
  readonly skill: string;
  readonly description: string;
  readonly emptyPrompt: string;
}

export const COMMANDS: readonly CommandSpec[] = [
  {
    name: "pstack",
    skill: "pstack-poteto-mode",
    description: "Route an engineering task through pstack poteto-mode.",
    emptyPrompt: "Help me choose and run the smallest suitable pstack workflow.",
  },
  {
    name: "pstack-help",
    skill: "pstack-poteto-help",
    description: "Explain pstack workflows, invocation, prerequisites, and troubleshooting.",
    emptyPrompt: "Introduce pstack and recommend a first workflow.",
  },
  {
    name: "pstack-setup",
    skill: "pstack-setup-pstack",
    description: "Configure optional pstack delegation model preferences for OpenCode.",
    emptyPrompt: "Inspect the available delegation settings and help me configure pstack.",
  },
];

export async function registerCommands(
  context: Pick<Plugin.Context, "command" | "session">,
): Promise<void> {
  await context.command.transform((editor) => {
    for (const command of COMMANDS) {
      editor.add({
        name: command.name,
        description: command.description,
        execute: async ({ sessionID, prompt, delivery }) => {
          const skills = prompt.skills ?? [];
          const target = skills.find((skill) => skill.id === command.skill && skill.mention)
            ?? { id: Skill.ID.make(command.skill) };
          await context.session.prompt({
            ...prompt,
            sessionID,
            text: prompt.text.trim() ? prompt.text : command.emptyPrompt,
            skills: [...skills.filter((skill) => skill.id !== command.skill), target],
            delivery,
          });
        },
      });
    }
  });
}
