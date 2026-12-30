import { isUtf8 } from 'node:buffer';
import { execFileSync, spawnSync } from 'node:child_process';
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const sources = {
  official: { repo: 'cursor/plugins', paths: ['pstack', 'scripts/check-pstack-docs.mjs', 'scripts/generate-pstack-harness-trees.mjs'] },
  reference: { repo: 'wangzhankun/pstack4codex', paths: ['plugins/pstack', 'tests'] },
};
const git = (cwd, ...args) => execFileSync('git', args, { cwd, maxBuffer: 32 * 1024 * 1024 });
const json = value => JSON.stringify(value, null, 2) + '\n';

function tree(repo, commit, paths) {
  const files = new Map();
  for (const row of git(repo, 'ls-tree', '-rz', commit, '--', ...paths).toString().split('\0')) {
    if (!row) continue;
    const [mode, , oid] = row.slice(0, row.indexOf('\t')).split(' ');
    const path = row.slice(row.indexOf('\t') + 1);
    if (!/^[\p{L}\p{M}\p{N} _./()+-]+$/u.test(path) || path.split('/').some(part => ['.', '..', ''].includes(part))) {
      throw Error(`Unsupported upstream path: ${JSON.stringify(path)}`);
    }
    files.set(path, { mode, oid });
  }
  return files;
}

function destination(root, path) {
  let target = root;
  for (const part of path.split('/')) {
    target = join(target, part);
    if (lstatSync(target, { throwIfNoEntry: false })?.isSymbolicLink()) throw Error(`Local symlink: ${path}`);
  }
  return target;
}

function assertClean(root) {
  if (git(root, 'status', '--porcelain').length) throw Error('Use a clean checkout for --apply');
  return git(root, 'rev-parse', 'HEAD').toString().trim();
}

function replace(root, { path, bytes, executable, remove, previous }) {
  const target = destination(root, path);
  mkdirSync(dirname(target), { recursive: true });
  const dir = mkdtempSync(join(dirname(target), '.pstack-sync-'));
  try {
    const stage = join(dir, 'new');
    if (!remove) writeFileSync(stage, bytes, { mode: executable ? 0o755 : 0o644 });
    const info = lstatSync(target, { throwIfNoEntry: false });
    if (info ? !info.isFile() || !previous?.equals(readFileSync(target)) : previous) {
      throw Error(`Destination changed during sync: ${path}`);
    }
    if (remove) rmSync(target);
    else renameSync(stage, target);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function adapt(path, bytes) {
  if (!/^skills\/[^/]+\/SKILL\.md$/.test(path)) return bytes;
  const text = bytes.toString();
  if (!text.startsWith('---\n') || !text.includes('\n---\n')) throw Error(`Invalid skill header: ${path}`);
  const end = text.indexOf('\n---\n');
  const header = text.slice(0, end).replace(/\n(?:disable-model-invocation|icon|color):[^\n]*/g, '');
  const invoke = path === 'skills/setup-pstack/SKILL.md';
  return Buffer.from(`${header}\nmetadata:\n  opencode/autoinvoke: ${invoke}\n---\n\nRead [OpenCode execution rules](../../OPENCODE.md) once per session before using this skill.\n${text.slice(end + 5)}`);
}

function merge(dir, current, base, next) {
  if (current.equals(base) || current.equals(next)) return next;
  if (next.equals(base)) return current;
  const files = [current, base, next].map((bytes, i) => {
    const file = join(dir, `merge-${i}`);
    writeFileSync(file, bytes);
    return file;
  });
  const result = spawnSync('git', ['merge-file', '-p', ...files], { maxBuffer: 32 * 1024 * 1024 });
  if (result.error) throw result.error;
  return result.status === 0 ? result.stdout : null;
}

function planFile(root, dir, repo, name, before, after) {
  const path = name.slice('pstack/'.length);
  if (name === 'pstack/skills/poteto-mode/scripts/bootstrap.ts') return { note: 'Retain plugin-managed dependencies' };
  if (!name.startsWith('pstack/') || !/^(skills|agents|assets|docs\/guide|automations\/benny)\//.test(path)) {
    if (['pstack/plugin.json', 'pstack/.cursor-plugin/plugin.json', 'pstack/.gitignore'].includes(name)) return { note: 'Metadata only' };
    return { review: 'Check upstream changes against the OpenCode implementation' };
  }
  if (path.startsWith('docs/guide/zh/') || path.endsWith('.log') || path.split('/').some(part => part.startsWith('.') || part === 'node_modules') ||
      [before, after].some(entry => entry && !['100644', '100755'].includes(entry.mode))) {
    return { review: 'Reserved path or unsupported file type' };
  }
  const target = destination(root, path);
  const info = lstatSync(target, { throwIfNoEntry: false });
  if (info && !info.isFile()) return { review: 'Local path is not a file' };
  const previous = info && readFileSync(target);
  if (!before && previous) return { review: 'Already exists locally' };
  if (before && !previous) return { review: 'Previously removed locally' };
  const crlf = previous?.includes('\r\n') && isUtf8(previous) && /^i\/lf\s+w\/crlf\s/.test(git(root, 'ls-files', '--eol', '--', path).toString());
  const current = crlf ? Buffer.from(previous.toString().replaceAll('\r\n', '\n')) : previous;
  const localExecutable = info && (info.mode & 0o111) !== 0;
  const blob = entry => git(repo, 'cat-file', 'blob', entry.oid);
  const original = before && blob(before);
  if (!after) {
    if (!current.equals(original) || localExecutable !== (before.mode === '100755') || path.endsWith('/SKILL.md') || path.startsWith('docs/guide/')) return { review: 'Check removal of adapted file, guide or skill' };
    return { path, previous, remove: true };
  }
  const updated = blob(after);
  const next = adapt(path, updated);
  const bytes = before ? merge(dir, current, adapt(path, original), next) : next;
  if (!bytes) return { review: 'Three-way merge conflict, local file preserved' };
  const executable = before && before.mode === after.mode ? localExecutable : after.mode === '100755';
  const change = { path, previous, bytes, executable };
  if (crlf && !bytes.includes(0) && isUtf8(bytes)) change.bytes = Buffer.from(bytes.toString().replaceAll(/(?<!\r)\n/g, '\r\n'));
  if (path.startsWith('automations/')) change.review = 'Verify opt-in behavior and external write permissions';
  if (path.startsWith('docs/guide/') && path.endsWith('.md')) change.review = 'Update the Chinese OpenCode guide';
  if (path.endsWith('.md') && !path.startsWith('docs/guide/')) {
    const existing = new Set(current?.toString().split('\n'));
    const platform = /\.cursor\b|\bCursor\b|Bugbot|AskQuestion|generalPurpose|`Task`|cloud_base_branch|run_in_background|agent-transcripts|`\/[a-z][a-z-]*`/;
    if (bytes.toString().split('\n').some(line => !existing.has(line) && platform.test(line))) {
      change.review = 'Map new platform-specific instructions to OpenCode';
    }
  }
  return change;
}

export function sync(root, { apply = false, remotes = {} } = {}) {
  const startingHead = apply && assertClean(root);
  if (lstatSync(join(root, 'upstream-review.json'), { throwIfNoEntry: false })) throw Error('Resolve upstream-review.json first');
  const lock = destination(root, 'upstream.json');
  const previous = readFileSync(lock);
  const pins = JSON.parse(previous.toString());
  const temp = mkdtempSync(join(tmpdir(), 'pstack-upstream-'));
  const changes = [];
  const review = {};
  const report = [];
  try {
    for (const [key, { repo, paths }] of Object.entries(sources)) {
      const base = pins[key];
      if (!/^[a-f0-9]{40}$/.test(base)) throw Error(`Invalid ${key} pin`);
      const dir = join(temp, key);
      git(temp, 'clone', '--quiet', '--bare', '--depth=1', '--filter=blob:none', '--branch=main', remotes[key] ?? `https://github.com/${repo}.git`, dir);
      const head = git(dir, 'rev-parse', 'HEAD').toString().trim();
      if (head === base) continue;
      git(dir, 'fetch', '--quiet', '--depth=1', '--filter=blob:none', 'origin', base);
      const old = tree(dir, base, paths);
      const fresh = tree(dir, head, paths);
      const names = [...new Set([...old.keys(), ...fresh.keys()])].filter(name =>
        old.get(name)?.oid !== fresh.get(name)?.oid || old.get(name)?.mode !== fresh.get(name)?.mode);
      if (!names.length) continue;
      report.push(`### [${repo}](https://github.com/${repo}/compare/${base}...${head})`, '');
      pins[key] = head;
      if (key === 'official') {
        const { version } = JSON.parse(git(dir, 'show', `${head}:pstack/plugin.json`).toString());
        if (typeof version !== 'string' || !/^\d+\.\d+\.\d+[-+.\w]*$/.test(version)) throw Error('Invalid pstack version');
        pins.version = version;
      }
      for (const name of names.sort()) {
        const item = key === 'official' ? planFile(root, temp, dir, name, old.get(name), fresh.get(name)) : { note: 'Reference only' };
        if (item.path) changes.push(item);
        if (item.review) review[name] = item.review;
        report.push(`- \`${name}\` — ${item.review ?? item.note ?? (item.remove ? 'Remove' : 'Sync')}`);
      }
      report.push('');
    }
    if (!report.length) return '';
    if (Object.keys(review).length) report.unshift('Resolve `upstream-review.json` before merging. See `UPSTREAM.md`.', '');
    if (apply) {
      if (assertClean(root) !== startingHead) throw Error('HEAD changed during sync');
      for (const change of changes) replace(root, change);
      if (Object.keys(review).length) replace(root, { path: 'upstream-review.json', bytes: json(review) });
      replace(root, { path: 'upstream.json', previous, bytes: json(pins) });
    }
    return report.join('\n');
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || args[0] !== '--apply')) throw Error('Usage: node scripts/sync-upstream.mjs [--apply]');
  const root = dirname(dirname(fileURLToPath(import.meta.url)));
  process.stdout.write(sync(root, { apply: args.includes('--apply') }));
}
