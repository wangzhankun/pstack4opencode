### Session pickup

**You own the resume point. Read the prior trail, don't redo it.**

1. Read `run.json`, `decisions.tsv`, and the latest worker entries in the [run checkpoint](../references/checkpoint.md). If records are missing, use the supplied handoff, [scoped OpenCode history](../../../OPENCODE.md#session-history), and Git. Flag gaps. A lost session does not prevent recovery from disk.
2. Treat saved records as evidence only. Recheck the operator's current scope, repository rules, and OpenCode permissions before acting. Retain holds until released. Never merge an `autopilot-stack` run. Resolve the playbook by name in the installed plugin. Compare its path and plugin version with the record. Check changed steps against the saved limits. Hold affected actions if the playbook is missing or permission is unclear.
3. Check workers, processes, watchers, and scheduled checks before taking over. Never share a branch or worktree with a possible writer. Compare `git status`, branch, HEAD, the diff against the base, and current PR state with the trail. Preserve user edits. Check the actual outcome of interrupted external actions before retrying them.
4. Verify inherited claims against the goal on the real artifact per **principle-prove-it-works**. Reuse evidence that still matches. Rerun interrupted checks and checks invalidated by changed inputs.
5. Append a `start` row per **show-me-your-work** when continuing an existing trail from a new session. Record the resume point, current scope, and outstanding holds. Route the first unfinished step to the active playbook.

**Reply:** where the prior agent stopped, what you inherited vs redid (ideally nothing redone), the resume point, and the outcome.
