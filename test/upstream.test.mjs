import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { sync } from '../scripts/sync-upstream.mjs';

function fixture(t) {
  const temp = mkdtempSync(join(tmpdir(), 'upstream test '));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  function repo(name) {
    const cwd = join(temp, name);
    mkdirSync(cwd);
    const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
    git('init', '-q', '-b', 'main');
    git('config', 'core.autocrlf', 'false');
    git('config', 'uploadpack.allowFilter', 'true');
    const write = (path, content) => {
      const file = join(cwd, path);
      mkdirSync(dirname(file), { recursive: true });
      if (content === null) rmSync(file);
      else writeFileSync(file, content);
    };
    const commit = files => {
      for (const [path, content] of Object.entries(files)) write(path, content);
      git('add', '-A');
      git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '-qm', 'snapshot');
      return git('rev-parse', 'HEAD');
    };
    return { cwd, git, write, commit, read: path => readFileSync(join(cwd, path), 'utf8'), url: pathToFileURL(cwd).href };
  }
  const upstream = repo('source');
  const reference = repo('codex');
  const local = repo('port');
  const pins = {
    official: upstream.commit({
      'pstack/plugin.json': '{"version":"1.0.0"}',
      'pstack/skills/a/page.md': 'old\nline2\nline3\nline4\nold\n',
      'pstack/assets/remove': 'original',
      'pstack/agents/one.md': 'old',
    }),
    reference: reference.commit({ 'README.md': 'codex' }),
  };
  local.commit({
    'upstream.json': JSON.stringify(pins),
    'skills/a/page.md': 'local\nline2\nline3\nline4\nold\n',
    'assets/remove': 'original',
    'agents/one.md': 'OpenCode',
  });
  const run = (apply = true) => sync(local.cwd, { apply, remotes: { official: upstream.url, reference: reference.url } });
  return { upstream, reference, local, run };
}

test('sync ignores unrelated plugins, generated copies and unrelated Codex commits', t => {
  const { upstream, reference, run, local } = fixture(t);
  const lock = local.read('upstream.json');
  upstream.commit({ 'other/skills/b/SKILL.md': 'ignored', 'harness/pstack/claude-code/README.md': 'ignored' });
  reference.commit({ 'README.md': 'updated' });
  assert.equal(run(), '');
  assert.equal(local.read('upstream.json'), lock);
});

test('preview and apply merge separate edits, adapt skills, remove clean files and track references once', t => {
  const { upstream, reference, run, local } = fixture(t);
  const official = upstream.commit({
    'pstack/skills/a/page.md': 'old\nline2\nline3\nline4\nnew\n',
    'pstack/skills/b/SKILL.md': '---\nname: b\ndescription: Test\nicon: crown\n---\n\n# New\n',
    'pstack/assets/remove': null,
    'pstack/plugin.json': '{"version":"1.1.0"}',
    'pstack/skills/poteto-mode/scripts/bootstrap.ts': 'never import',
  });
  const codex = reference.commit({ 'plugins/pstack/skills/b/SKILL.md': 'reference' });
  const report = run(false);
  assert.match(report, /Reference only/);
  assert.equal(local.read('assets/remove'), 'original');
  assert.equal(run(), report);
  assert.deepEqual(JSON.parse(local.read('upstream.json')), { official, reference: codex, version: '1.1.0' });
  assert.equal(local.read('skills/a/page.md'), 'local\nline2\nline3\nline4\nnew\n');
  assert.match(local.read('skills/b/SKILL.md'), /opencode\/autoinvoke: false[\s\S]*OPENCODE.md/);
  assert.doesNotMatch(local.read('skills/b/SKILL.md'), /icon:|reference/);
  assert.equal(existsSync(join(local.cwd, 'skills/poteto-mode/scripts/bootstrap.ts')), false);
  assert.equal(existsSync(join(local.cwd, 'assets/remove')), false);
  assert.throws(() => run(), /clean checkout/);
  local.commit({});
  assert.equal(run(), '');
});

test('overlaps stay local and platform changes, new modules and adapter changes require review', t => {
  const { upstream, run, local } = fixture(t);
  upstream.commit({
    'pstack/agents/one.md': 'Cursor',
    'pstack/skills/a/tips.md': 'Use AskQuestion',
    'pstack/automations/another/setup.md': 'unknown',
    'scripts/generate-pstack-harness-trees.mjs': 'never execute',
    'pstack/docs/guide/page.md': 'translate this',
  });
  run();
  assert.equal(local.read('agents/one.md'), 'OpenCode');
  const pending = JSON.parse(local.read('upstream-review.json'));
  assert.equal(Object.keys(pending).length, 5);
  assert.match(pending['pstack/agents/one.md'], /conflict/);
  assert.equal(existsSync(join(local.cwd, 'scripts/generate-pstack-harness-trees.mjs')), false);
  assert.throws(() => run(false), /Resolve/);
});

test('symlinks cannot redirect an upstream write', { skip: process.platform === 'win32' }, t => {
  const { upstream, run, local } = fixture(t);
  symlinkSync(upstream.cwd, join(local.cwd, 'assets/link'));
  local.commit({});
  upstream.commit({ 'pstack/assets/link/escaped': 'no' });
  assert.throws(() => run(), /symlink/);
  assert.equal(existsSync(join(upstream.cwd, 'escaped')), false);
});

test('a local edit during the second fetch aborts the entire proposal before writing', t => {
  const { upstream, reference, local } = fixture(t);
  const pin = local.read('upstream.json');
  upstream.commit({ 'pstack/assets/remove': 'new', 'pstack/assets/added': 'new' });
  const remotes = {
    official: upstream.url,
    get reference() {
      local.write('assets/remove', 'my edit');
      return reference.url;
    },
  };
  assert.throws(() => sync(local.cwd, { apply: true, remotes }), /clean checkout/);
  assert.equal(local.read('assets/remove'), 'my edit');
  assert.equal(local.read('upstream.json'), pin);
  assert.equal(existsSync(join(local.cwd, 'assets/added')), false);
});

test('file and pin updates leave hard-linked copies unchanged', t => {
  const { upstream, reference, run, local } = fixture(t);
  const pin = local.read('upstream.json');
  linkSync(join(local.cwd, 'assets/remove'), join(local.cwd, '../outside'));
  linkSync(join(local.cwd, 'upstream.json'), join(local.cwd, '../pin'));
  upstream.commit({ 'pstack/assets/remove': 'new', 'pstack/assets/使用 说明.md': 'updated' });
  reference.commit({ 'tests/单元测试.md': 'reference' });
  assert.match(run(), /单元测试/);
  assert.equal(local.read('../outside'), 'original');
  assert.equal(local.read('../pin'), pin);
  assert.equal(local.read('assets/remove'), 'new');
  assert.equal(local.read('assets/使用 说明.md'), 'updated');
});

test('CRLF worktrees preserve local lines without spurious merge conflicts', t => {
  const { upstream, run, local } = fixture(t);
  local.git('config', 'core.autocrlf', 'true');
  local.write('skills/a/page.md', null);
  local.git('checkout', '--', 'skills/a/page.md');
  assert.match(local.read('skills/a/page.md'), /\r\n/);
  upstream.commit({ 'pstack/skills/a/page.md': 'old\nline2\nline3\nline4\nnew\n' });
  assert.doesNotMatch(run(), /conflict/);
  assert.equal(local.read('skills/a/page.md'), 'local\r\nline2\r\nline3\r\nline4\r\nnew\r\n');
});

test('upstream removals preserve local executable changes', { skip: process.platform === 'win32' }, t => {
  const { upstream, run, local } = fixture(t);
  chmodSync(join(local.cwd, 'assets/remove'), 0o755);
  local.commit({});
  upstream.commit({ 'pstack/assets/remove': null });
  assert.match(run(), /Check removal/);
  assert.equal(local.read('assets/remove'), 'original');
});
