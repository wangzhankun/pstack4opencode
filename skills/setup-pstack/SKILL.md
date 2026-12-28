---
name: setup-pstack
description: "Configure OpenCode delegation models and reasoning variants for pstack. Use for setup-pstack or 配置 pstack 模型和推理预算。"
---

Read [OpenCode execution rules](../../OPENCODE.md) once per session before using this skill.

# Setup pstack

Follow [OpenCode delegation](../../OPENCODE.md#delegation). A delegate inherits the session model by default. A stored preference applies only when the current `subagent` tool exposes model selection and the chosen model is available.

1. Inspect the current `subagent` tool and the available model list, from `opencode models` or the model catalog the session exposes. Report supported model IDs and the variants each model offers. If the session exposes neither, offer inherited defaults.
2. Read the existing pstack-models.json in the OpenCode global configuration directory if present: `~/.config/opencode/pstack-models.json`, or `$XDG_CONFIG_HOME/opencode/pstack-models.json` when `XDG_CONFIG_HOME` is set. Ask only about unresolved preferences for a requested change. Support an inherited default, a shared model, or role-specific choices.
3. Use a JSON object keyed by role. Supported roles are `feature`, `refactoring`, `bug-fix`, `perf-issue`, `hillclimb`, `judgment and prose`, `swarm workers`, `arena runners`, `arena cross-judge pool`, and `interrogate reviewers`. Each value is an object with optional `model` and `variant` strings. Write `model` as `provider/model`, or as `provider/model#variant` to pick the variant in the same string. A variant is a named option of its model, usually a reasoning effort or token budget, and takes the place a separate effort level held. Because those options belong to one model, a `variant` needs a `model` beside it, and the two must agree when `model` already carries a `#variant`. The last three roles take arrays of these objects. Omitted fields inherit session settings. Validate each explicit choice against available options, and treat an unknown model or a variant the model does not list as invalid, never as a silent fallback.
4. Merge the requested preferences into the file, preserving unrelated entries. For a reset remove only the selected overrides. If the file is malformed, show the parse error before editing. Use an atomic replacement and read it back. If writing is unavailable, show the proposed JSON and path.
5. Summarize active roles and any inherited settings. The configuration applies to pstack delegation only, and each delegated task reads the file as it is then. Suggest a first task using poteto-mode.
