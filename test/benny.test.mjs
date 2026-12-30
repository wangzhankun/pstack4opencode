import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { parse } from "yaml";
import { autoinvoke, parseMarkdown } from "../src/frontmatter.ts";
import { loadSkills } from "../src/skills.ts";

const root = join(import.meta.dirname, "..");
const pack = join(root, "automations/benny");
const read = file => readFileSync(join(pack, file), "utf8");
const config = parse(read("templates/configuration.example.yaml"));
const workflows = { triage: "triage-issue-reports", reproduce: "reproduce-and-fix-issues" };

test("Benny ships in dry-run mode with thread-only replies and draft-only fixes", () => {
  assert.equal(config.dry_run, true);
  assert.equal(config.slack.allow_source_root_posts, false);
  assert.equal(config.slack.allow_worker_slack_writes, false);
  assert.equal(config.repository.draft_only, true);
  assert.equal(config.tracker.require_compensation_action, true);
  assert.equal(config.routing.owner_pings_default, false);
  assert.deepEqual(Object.values(config.models), [null, null, null, null]);
});

test("each prompt reaches a dormant workflow with registered pstack dependencies", async () => {
  const ids = new Set((await loadSkills(root)).map(skill => skill.id));
  for (const [name, skill] of Object.entries(workflows)) {
    const prompt = read(`templates/${name}-automation-prompt.md`);
    const file = `skills/${skill}/SKILL.md`;
    assert.ok(prompt.includes(`.opencode/automations/benny/${file}`));
    assert.ok(prompt.includes(".opencode/benny/configuration.yaml"));
    const { data, body } = parseMarkdown(read(file), file);
    assert.equal(data.name, skill);
    assert.equal(autoinvoke(data, file), false);
    assert.ok(!ids.has(`pstack-${skill}`));
    for (const [, id] of body.matchAll(/@(pstack-[\w-]+)/g)) assert.ok(ids.has(id), id);
    for (const marker of ["bug", "performance", "other"]) {
      assert.equal(config.verdict_markers[marker], `[benny:${marker}]`);
      assert.ok(prompt.includes(`[benny:${marker}]`));
      assert.ok(body.includes(`[benny:${marker}]`));
    }
  }
});
