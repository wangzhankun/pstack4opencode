### Pause safely

**You own a clean stop. Leave a checkpoint a cold-start agent can resume from.** This is explicit only. On "keep going", "going to bed, keep going", or "don't stop", do not pause.

1. Stop new work and polls. Tell running workers to stop. Check which workers, processes, and scheduled checks have stopped. Flag possible writers.
2. Preserve the working tree and index. A pause alone grants no permission to commit, publish, push, or discard edits. If the operator requests a checkpoint commit, include only your changes.
3. Append the hold to the [run checkpoint](../references/checkpoint.md). Create one for the active playbook if missing. Record dirty paths, the verified head, outstanding processes, evidence, and the first safe action on resume. For a disposable checkout, preserve your own edits in authorized persistent storage and report any work at risk.

**Reply:** where you stopped, the absolute checkpoint path, commits and uncommitted edits, possible writers, and the first action on resume.
