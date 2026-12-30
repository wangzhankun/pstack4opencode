import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import test from "node:test";
import { parse } from "yaml";
import { autoinvoke, parseMarkdown } from "../src/frontmatter.ts";
import { loadSkills } from "../src/skills.ts";

const root = join(import.meta.dirname, "..");
const pack = join(root, "automations/benny");
const read = file => readFileSync(join(pack, file), "utf8");
const config = parse(read("templates/configuration.example.yaml"));
const workflows = { triage: "triage-issue-reports", reproduce: "reproduce-and-fix-issues" };
const markdown = file => read(file).replaceAll("\r\n", "\n");
const setup = markdown("skills/setup-benny/SKILL.md");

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
  const dependencies = new Set();
  assert.ok(!ids.has("pstack-setup-benny"));
  assert.equal(autoinvoke(parseMarkdown(setup, "setup-benny").data, "setup-benny"), false);
  for (const [name, skill] of Object.entries(workflows)) {
    const prompt = read(`templates/${name}-automation-prompt.md`);
    const file = `skills/${skill}/SKILL.md`;
    assert.ok(prompt.includes(`.opencode/automations/benny/${file}`));
    assert.ok(prompt.includes(".opencode/benny/configuration.yaml"));
    const { data, body } = parseMarkdown(read(file), file);
    assert.equal(data.name, skill);
    assert.equal(autoinvoke(data, file), false);
    assert.ok(!ids.has(`pstack-${skill}`));
    for (const [, id] of body.matchAll(/@(pstack-[\w-]+)/g)) {
      assert.ok(ids.has(id), id);
      dependencies.add(id);
    }
    for (const marker of ["bug", "performance", "other"]) {
      assert.equal(config.verdict_markers[marker], `[benny:${marker}]`);
      assert.ok(prompt.includes(`[benny:${marker}]`));
      assert.ok(body.includes(`[benny:${marker}]`));
    }
  }
  assert.deepEqual(new Set(setup.match(/(?<=@)pstack-[\w-]+/g)), dependencies);
});

function repository(t) {
  const target = mkdtempSync(join(tmpdir(), "benny target "));
  t.after(() => rmSync(target, { recursive: true, force: true }));
  execFileSync("git", ["init", "--quiet", target]);
  return target;
}

function install(target, ...args) {
  const [, code] = markdown("FOR_AGENTS.md").match(/<<'JS'\n([\s\S]*?)\nJS\n/);
  return spawnSync(process.execPath, ["--input-type=module", "-", pack, target, ...args], {
    input: code, encoding: "utf8",
  });
}

test("setup previews, copies the entire pack and preserves local files on refresh", t => {
  const target = repository(t);
  const preview = install(target);
  assert.equal(preview.status, 0, preview.stderr);
  assert.match(preview.stdout, /FOR_AGENTS.md/);
  assert.deepEqual(readdirSync(target), [".git"]);
  const applied = install(target, "--apply");
  assert.equal(applied.status, 0, applied.stderr);
  const dest = join(target, ".opencode/automations/benny");
  const files = readdirSync(dest, { recursive: true, withFileTypes: true }).filter(f => f.isFile());
  assert.equal(files.length, 12);
  for (const file of files) {
    const path = join(file.parentPath, file.name);
    assert.equal(readFileSync(path, "utf8"), read(relative(dest, path)));
  }
  const settings = join(target, ".opencode/benny/configuration.yaml");
  assert.deepEqual(parse(readFileSync(settings, "utf8")), config);
  assert.equal(readFileSync(join(target, config.control.feature_map_path), "utf8"),
    read("skills/reproduce-and-fix-issues/references/feature-map.example.md"));
  writeFileSync(settings, "local settings");
  writeFileSync(join(dest, "notes.md"), "local notes");
  const refresh = install(target, "--apply");
  assert.equal(refresh.status, 0, refresh.stderr);
  assert.equal(refresh.stdout, "");
  assert.equal(readFileSync(settings, "utf8"), "local settings");
  assert.equal(readFileSync(join(dest, "notes.md"), "utf8"), "local notes");
});

test("conflicts block the copy before any target file changes", t => {
  const target = repository(t);
  const dest = join(target, ".opencode/automations/benny");
  mkdirSync(dest, { recursive: true });
  writeFileSync(join(dest, "README.md"), "edited locally");
  const result = install(target, "--apply");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /conflict .*README.md/);
  assert.deepEqual(readdirSync(dest), ["README.md"]);
  assert.equal(readFileSync(join(dest, "README.md"), "utf8"), "edited locally");
});

test("setup refuses a linked destination outside the target checkout", t => {
  const target = repository(t);
  const outside = repository(t);
  symlinkSync(outside, join(target, ".opencode"), "junction");
  assert.equal(install(target, "--apply").status, 1);
  assert.deepEqual(readdirSync(outside), [".git"]);
});

const [sample, verdicts] = [...markdown("README.md").matchAll(/```json\n([\s\S]*?)\n```/g)].map(m => JSON.parse(m[1]));
const dispatch = new Function("input", setup.match(/```js\n([\s\S]*?)\n```/)[1]);
const event = (workflow, data) => dispatch({ args: { channel: config.slack.source_channel_id, workflow }, event: { data } });

test("the documented sample routes both tasks to the same root without passing report text", () => {
  const [reply] = verdicts;
  assert.equal(reply.user, config.slack.triage_identity_user_id);
  assert.equal(reply.thread_ts, sample.trigger.ts);
  assert.equal(reply.text, config.verdict_markers.bug);
  for (const workflow of Object.keys(workflows)) {
    const { send } = event(workflow, sample.fixture.root);
    assert.ok(send.prompt.includes(`.opencode/automations/benny/templates/${workflow}-automation-prompt.md`));
    assert.deepEqual(JSON.parse(send.prompt.slice(send.prompt.indexOf("{"))), { trigger: sample.trigger });
    assert.ok(!send.prompt.includes(sample.fixture.root.text));
  }
});

test("the event action ignores replies, bots, edits, other channels and invalid input", () => {
  const root = sample.fixture.root;
  for (const change of [
    verdicts[0], { bot_id: "B1" }, { bot_profile: {} }, { subtype: "message_deleted" },
    { edited: {} }, { channel: "COTHER" }, { ts: "" }, { ts: 123.456 }, { user: null },
    { thread_ts: "1730000000.000002" }, { type: "reaction_added" },
  ]) assert.equal(event("triage", { ...root, ...change }), undefined);
  assert.equal(event("triage", undefined), undefined);
  assert.equal(dispatch({ event: { data: root } }), undefined);
  assert.equal(event("../other", root), undefined);
});
