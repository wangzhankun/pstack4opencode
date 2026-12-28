import assert from "node:assert/strict";
import test from "node:test";
import { autoinvoke, parseMarkdown, requiredString } from "../src/frontmatter.ts";

test("parseMarkdown separates YAML frontmatter from the skill body", () => {
  const document = parseMarkdown(
    "---\nname: example\ndescription: Example skill\nmetadata:\n  opencode/autoinvoke: false\n---\n\n# Example\n",
    "SKILL.md",
  );
  assert.equal(document.data.name, "example");
  assert.equal(document.body, "\n# Example\n");
  assert.equal(autoinvoke(document.data, "SKILL.md"), false);
});

test("OpenCode autoinvoke takes precedence over the compatibility field", () => {
  const document = parseMarkdown(
    "---\nmetadata:\n  opencode/autoinvoke: true\ndisable-model-invocation: true\n---\nBody\n",
    "SKILL.md",
  );
  assert.equal(autoinvoke(document.data, "SKILL.md"), true);
});

test("agent Markdown without frontmatter remains valid", () => {
  const document = parseMarkdown("# Agent\n\nFollow the brief.\n", "agent.md");
  assert.deepEqual(document.data, {});
  assert.equal(document.body, "# Agent\n\nFollow the brief.\n");
});

test("invalid frontmatter fails with the source path", () => {
  assert.throws(() => parseMarkdown("---\nname: broken\n", "broken.md"), /broken\.md: unclosed/);
  assert.throws(() => requiredString({ name: "" }, "name", "broken.md"), /broken\.md/);
  assert.throws(
    () => autoinvoke({ metadata: { "opencode/autoinvoke": "false" } }, "broken.md"),
    /must be a boolean/,
  );
});
