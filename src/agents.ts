import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Agent, type Plugin } from "@opencode/plugin";
import { optionalString, parseMarkdown } from "./frontmatter.ts";

export interface AgentDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly system: string;
}

const DEFAULT_DESCRIPTIONS: Record<string, string> = {
  "poteto-agent": "Execute a bounded pstack workflow with poteto-mode's engineering discipline.",
  "comment-sicko": "Review scoped comments and workaround code without changing application logic.",
};

export async function loadAgents(root: string): Promise<readonly AgentDefinition[]> {
  const source = path.join(root, "agents");
  const entries = await readdir(source, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => entry.name)
    .sort();

  return Promise.all(
    files.map(async (filename): Promise<AgentDefinition> => {
      const basename = filename.slice(0, -3);
      const file = path.join(source, filename);
      const document = parseMarkdown(await readFile(file, "utf8"), file);
      const description =
        optionalString(document.data, "description", file) ?? DEFAULT_DESCRIPTIONS[basename];
      if (!description) throw new Error(`${file}: an agent description is required`);
      const system = document.body.trim();
      if (!system) throw new Error(`${file}: agent instructions must not be empty`);
      return {
        id: `pstack-${basename}`,
        name: optionalString(document.data, "name", file) ?? basename,
        description,
        system,
      };
    }),
  );
}

export async function registerAgents(
  context: Pick<Plugin.Context, "agent">,
  agents: readonly AgentDefinition[],
): Promise<void> {
  await context.agent.transform((editor) => {
    for (const definition of agents) {
      if (editor.get(definition.id)) {
        // Agent files use the same user-override convention as skill files.
        continue;
      }
      editor.update(definition.id, (agent) => {
        agent.name = Agent.Name.make(definition.name);
        agent.description = definition.description;
        agent.mode = "subagent";
        agent.system = definition.system;
      });
    }
  });
}
