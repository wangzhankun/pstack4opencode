import { fileURLToPath } from "node:url";
import { Plugin } from "@opencode/plugin";
import { loadAgents, registerAgents } from "./agents.ts";
import { registerCommands } from "./commands.ts";
import { loadSkills, registerSkills } from "./skills.ts";

const packageRoot = fileURLToPath(new URL("../", import.meta.url));

export function createPlugin(root: string): Plugin.Plugin {
  return Plugin.define({
    id: "pstack",
    async setup(context) {
      const [skills, agents] = await Promise.all([loadSkills(root), loadAgents(root)]);
      await registerSkills(context, skills);
      await registerAgents(context, agents);
      await registerCommands(context);
    },
  });
}

export default createPlugin(packageRoot);
