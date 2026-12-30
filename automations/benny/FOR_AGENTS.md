# Set up Benny in an OpenCode project

Use this entry point only on request. The directory containing this file is the source pack. Confirm the intended target repository and scope from the request. Leave plugin files read-only. Never register these files as OpenCode skills, commands, hooks or plugins.

`benny-triage` handles one new human report, checks its attachments, cause and tracker history, then proposes one verdict in the original Slack thread. `benny-reproduce` handles the same root. It trusts only the configured triage identity, respects fix ownership, verifies existing changes and requires two real UI reproductions before a bounded fix. Only a verified fix qualifies for a draft pull request. Never merge or deploy.

Setup grants no authority to contact services, post messages, touch tracker records, push, publish, schedule jobs or change existing automations. Require explicit user permission for each action and destination. An unattended run needs preapproved scope enforced by the runner's permissions. If the scope is ambiguous, keep the result local. Never put credentials in a prompt, fixture, checkout or worker environment.

## Preview and copy

Set `PACK` to the absolute source directory and `TARGET` to the target Git root. Run this block with Node.js 22.18 or later. The default preview reads local files only. To install after the user requests local setup, append `--apply` after `"$TARGET"` on the first line. Use a trusted source pack and a quiet target checkout.

```sh
node --input-type=module - "$PACK" "$TARGET" <<'JS'
import { constants, copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, relative } from 'node:path';

const [source, target, mode] = process.argv.slice(2);
if (!isAbsolute(source) || !isAbsolute(target)) throw Error('Use absolute paths');
if (!existsSync(join(source, 'skills/setup-benny/SKILL.md'))) throw Error('Expected a Benny pack');
const root = realpathSync(target);
if (!existsSync(join(root, '.git'))) throw Error('Expected a Git root');
const pack = join('.opencode', 'automations', 'benny');
const files = new Map();
for (const info of readdirSync(source, {recursive: true, withFileTypes: true})) {
  if (info.isDirectory()) continue;
  const path = join(info.parentPath, info.name);
  if (!info.isFile()) throw Error(path);
  files.set(join(pack, relative(source, path)), path);
}
files.set('.opencode/benny/configuration.yaml', join(source, 'templates/configuration.example.yaml'));
files.set('.opencode/benny/feature-map.md', join(source, 'skills/reproduce-and-fix-issues/references/feature-map.example.md'));
const pending = [];
for (const [name, path] of files) {
  if (!lstatSync(path).isFile()) throw Error(path);
  const dest = join(root, name);
  for (let dir = dirname(dest); dir !== root; dir = dirname(dir)) {
    const info = lstatSync(dir, {throwIfNoEntry: false});
    if (info && !info.isDirectory()) throw Error(dir);
  }
  const info = lstatSync(dest, {throwIfNoEntry: false});
  if (!info) {
    console.log('add', name);
    pending.push([path, dest]);
  } else if (!info.isFile()) {
    throw Error(dest);
  } else if (name.startsWith(pack) && !readFileSync(path).equals(readFileSync(dest))) {
    console.error('conflict', name);
    process.exitCode = 1;
  }
}
if (mode === '--apply' && !process.exitCode) {
  for (const [path, dest] of pending) {
    mkdirSync(dirname(dest), {recursive: true});
    copyFileSync(path, dest, constants.COPYFILE_EXCL);
  }
}
JS
```

Compare each conflict against the trusted source. Merge only authorized changes and preserve local edits. Report ambiguous conflicts before replacing anything. Leave destination-only files and user-owned configuration intact. If this is already the installed copy, skip recopying it.

Verify `FOR_AGENTS.md`, `README.md`, all three workflow files, four references and three templates in the target. Read `.opencode/automations/benny/skills/setup-benny/SKILL.md` there and continue with [setup](skills/setup-benny/SKILL.md). Report local changes, outstanding configuration, test results and which integrations remain disabled.
