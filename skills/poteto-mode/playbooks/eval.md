### Eval

**You own the experiment design. Plan, blind, run, synthesize.** Scale the design to the change: skip full evals for mechanical fixes, and use only the controls that can change the merge decision.

**Non-negotiables for blinding:**

- Keep labels that reveal the experiment out of visible paths, instructions and prompts. Preserve ordinary project terms such as `test` when they are part of the original task.
- The candidate prompt looks like an organic user request. State the goal, not the meta.
- No chain-eliciting cues. Don't ask the candidate to list which skills, principles, or files they applied. Ask for design notes generally and grade chain-following from code shape, not self-report.
- Sanitize directory and slug names. Use project-shaped names a user might pick.
- Don't tell the candidate other candidates exist.
- The judge can know it's judging but sees outputs by sanitized label only, never by model name.
- Comparing two variants: one judge scores both sets in a single pass on one scale, blind to which set each output came from. For pairwise judging, swap A/B order across two passes (count order flips as ties) to cancel position bias, and check whether winners are simply longer (verbosity bias).

**Steps:**

1. **Frame and preregister.** Freeze the variants, tasks, grading checks, exclusion rule, and promote threshold before running. Pair the variant against an unmodified control arm on identical `(task, model)` cells. Add a negative-control task when the edit could over-trigger or bloat unrelated work. For multi-part edits, run an ablation (minimal subset or leave-one-out) so dead clauses do not ride along. Define deterministic behavioral checks first; write a 3-6 criterion rubric only for subjective dimensions a judge must score, and hold both back from candidates.
2. **Set up sanitized environments.** Give each participant a separate project directory with only its assigned inputs. Keep the other variants, grading materials and run logs outside it. Inspect the role prompt, worker file and visible paths for leaks. If the host cannot isolate them, report the limitation and mark blinding unverified.
3. **Author organic prompts.** Use what a user would type. No leakage of what's being measured. Pilot baseline once to rule out ceiling or floor effects before scaling up.
4. **Run independent trials.** Use the neutral `general` subagent with the worker kickoff, assigned directory and task only. The `pstack-poteto-agent` role loads the operator's entire playbook and can expose the experiment. Keep Arena instructions and scoring criteria in the parent session. Use the [delegation table](../../../OPENCODE.md#delegation) for model selection. Run independent participants concurrently where possible with the same prompt per `(task, model)` cell. Run `k >= 2` trials per cell when variance could change the verdict. Report spread or `pass^k` and mark gaps inside noise inconclusive.
5. **Grade deterministically first, then spawn one blinded judge** using a different model if available, per the **arena** skill's Phase C (skip the judge when deterministic checks decide the outcome). Judge sees outputs by sanitized label and the subjective rubric only. Never a model name.
6. **Verify manipulation adherence and zero contamination from transcripts, not self-report.** Read each candidate's scoped session transcript per OPENCODE.md. Mark adherence unknown if unavailable. Confirm treatment opened the variant and control never read sibling variants, git history, or other runs. Grade chain-following from the files really read plus output shape, never self-report. When dropouts or non-adherence occur, report intention-to-treat totals over all assigned runs before any per-protocol slice.
7. **Read every candidate output yourself** end to end. Compare to the judge's verdict. Disagreement means a model is biased or the rubric is ambiguous. When output quality is human-read prose or judgment, include blinded baseline-vs-variant pairs so the operator can judge quality directly. Synthesize.

**Reply:** variant under test, checks and rubric, per-candidate notes, judge's verdict (if run), blinded pairs (when prose or judgment matters), your synthesis, and a recommendation for whether to promote, trim, or reject the variant.
