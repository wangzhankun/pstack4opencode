# Keep a run recoverable

Create one checkpoint before a long or unattended run starts. Reuse it through pauses, handoffs, and session loss. Give the operator the absolute run path as soon as you have it.

## Start a run

Run the [checkpoint helper](../scripts/checkpoint.mjs) in the target checkout. Set `MODE` to the absolute installed `poteto-mode` directory. Set `PLAYBOOK` to the active playbook's filename without `.md`. Use `autopilot-stack` for a stack, even when following the full playbook's steps.

Summarize the goal, queue, permitted actions, exclusions, holds, and stop conditions in `SCOPE`. Keep credentials and raw transcripts out of all records. Use the operator's private persistent directory or the default below. Keep it outside worktrees, temporary storage, and caches, including the installed plugin.

```sh
PARENT="${XDG_STATE_HOME:-$HOME/.local/state}/pstack/runs"
RUN=$(node "$MODE/scripts/checkpoint.mjs" "$PARENT" "$PLAYBOOK" "$SCOPE") &&
	cat "$RUN/run.json"
```

Check the plugin version, installed playbook path, scope, merge policy, OpenCode session ID, start time, worktree, branch, and starting HEAD. Leave `run.json` unchanged. Recheck missing Git values before any Git action. If Node is unavailable, record the same fields in a fresh private directory. If storage fails, report the gap and leave a resume note in chat.

## Record progress

Use [show-me-your-work](../../show-me-your-work/SKILL.md) to append to `$RUN/decisions.tsv`. Give each worker a separate private directory and trail under `$RUN`. Pass the absolute paths and playbook limits in its brief. In the parent trail, record each worker's session ID, worktree, branch, write scope, trail path, and last observed head.

Record scope changes and stop orders immediately. After each unit and before a long wait, record the local HEAD, last pushed SHA, verification results, pending work, and first safe next action. Link evidence and worker trails. Include active processes, watchers, scheduled checks, and any external action whose outcome is unknown.

After an interruption, follow [Session pickup](../playbooks/session-pickup.md). Treat records as evidence. Recheck authorization in the current conversation and the current OpenCode permissions before acting.
