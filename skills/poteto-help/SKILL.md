---
name: poteto-help
description: "Explain Pstack for OpenCode, choose a workflow, or troubleshoot a run. Use for poteto-help or pstack 使用帮助。"
metadata:
  opencode/autoinvoke: false
---

Read [OpenCode execution rules](../../OPENCODE.md) once per session before using this skill.

# Poteto help

Answer help questions in the user's language. Give one copyable request and link the local chapter or skill you read. Leave the suggested task unstarted. If the user explicitly asks you to do the work, follow [poteto-mode](../poteto-mode/SKILL.md) within their scope.

Use the installed [OpenCode guide](../../docs/guide/zh/README.md). Read the relevant section and check details against the installed skill or playbook. The original English guide uses upstream command names. Use `/pstack`, `/pstack-help`, `/pstack-setup` and `@pstack-` skill IDs in OpenCode.

| Question | Local guide |
| --- | --- |
| First run, model inheritance or cost | [Setup](../../docs/guide/zh/01-setup.md) and [model preferences](../setup-pstack/SKILL.md) |
| How to describe a task or limit its scope | [Routing](../../docs/guide/zh/02-poteto-mode.md) and [prompting](references/prompting.md) |
| Investigate a symptom or recover context | [Understanding code](../../docs/guide/zh/03-understand.md) |
| Compare designs, split checks or review a branch | [Design and review](../../docs/guide/zh/04-design.md) |
| Reproduce, fix, refactor or optimize | [Implementation](../../docs/guide/zh/05-build-and-clean.md) |
| Verify behavior, check a measurement or follow a PR | [Verification and delivery](../../docs/guide/zh/06-verify-and-ship.md) |
| Leave work running, pause or resume | [Unattended work](../../docs/guide/zh/07-overnight.md) |
| Redirect an ongoing task | [Principles](../../docs/guide/zh/08-principles.md) |
| Create a project skill or change a recurring workflow | [Customization](../../docs/guide/zh/09-make-it-yours.md) |
| Troubleshoot a run or find an example | [Troubleshooting](../../docs/guide/zh/10-recipes-and-pitfalls.md) and [recipes](references/recipes.md) |

For a first task, suggest `/pstack` with a goal and a check that can fail. Model setup is optional. For troubleshooting, compare the tools and evidence available in this session with what the workflow needs. Identify the first missing prerequisite and give a way to check it.
