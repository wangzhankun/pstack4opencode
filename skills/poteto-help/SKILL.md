---
name: poteto-help
description: "Explain Pstack for OpenCode, choose a workflow, or troubleshoot a run. Use for poteto-help or pstack 使用帮助。"
metadata:
  opencode/autoinvoke: false
---

Read [OpenCode execution rules](../../OPENCODE.md) once per session before using this skill.

# Poteto help

Answer in the user's language. Use the installed files to check names, prerequisites and behavior. Give one copyable request for their task.

- For a first task, suggest `/pstack` or `@pstack-poteto-mode` with a description of the outcome and checks. Setup is optional. For model preferences read [setup-pstack](../setup-pstack/SKILL.md).
- For a workflow, inspect [the router](../poteto-mode/SKILL.md) and the matching playbook. For a narrow request read the corresponding sibling skill directly.
- For examples read [recipes](references/recipes.md) or [prompting](references/prompting.md). Use the skill name as shown by the current client.
- For troubleshooting compare the actual tools and evidence with the relevant workflow. Explain any unavailable integration and give the next executable step.
