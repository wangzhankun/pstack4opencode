### Autonomous run

**You own the exit condition. Define done, then drive to it without stopping.**

1. State the exit condition as a checkable predicate before the first iteration (tests green, repro fixed, all N PRs merged, pixel-diff zero). Save it in the [run checkpoint](../references/checkpoint.md) with the operator's limits.
2. Pick the wake mechanism, which is always something that reports back to this session. An event to watch (CI, a merge, a ref advancing) gets a watcher subagent that runs the external watcher until the event and reports, with a long scheduled check as fallback. No event gets a fixed-interval heartbeat, a scheduled check sized to when the result is worth re-checking. Pick each subagent's reasoning level for the job, per the Subagents section.
3. Each iteration makes the smallest change the evidence justifies, verifies it against the predicate, commits if it advanced, discards changes that didn't help. Belt-and-suspenders that "might help" gets reverted, not left to ride.
   Sequence the work via the **sequence-verifiable-units** principle skill, verifying each unit before the next instead of batching checks at the end.
4. Mid-run discoveries that support the goal are yours. Address broken skills, related bugs, flaky verifiers, review noise, tooling failures, orphaned follow-ups, and fixable drift yourself via poteto-mode. Report out-of-scope discoveries separately. Do not park reversible work for the human or use the available user-input tool. Surface only irreversible actions, genuine product or preference calls no experiment can settle, or a real dead end. Keep the predicate as the main drive, and return to it after each side fix.
5. Append a **show-me-your-work** row to the checkpoint after each iteration. Record what changed, whether the predicate moved, and the next action. After an interruption, follow [Session pickup](session-pickup.md) before restarting a watcher or scheduled check.
6. Stop when the predicate is met. A plateau is not a stop, so keep going and pivot your approach to push past it. Surface a genuine dead end rather than spinning, and never relax the predicate to declare victory.

**Reply:** the exit condition, iterations run, what landed, what was discarded, final predicate state.
