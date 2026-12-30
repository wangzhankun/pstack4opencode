import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

const entry = path.join(import.meta.dirname, "../statechart.mjs");
const clean = path.join(import.meta.dirname, "lean-corpus/Clean");

for (const side of ["input", "output"]) {
  test(`Lean completes with closed child ${side} pipes`, { skip: process.platform === "win32" }, (t) => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "statechart-pipes-"));
    t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
    const out = path.join(tmp, "out");
    const preload = path.join(tmp, "closed-pipes.mjs");
    fs.writeFileSync(preload, `
      import cp from "node:child_process";
      import { syncBuiltinESMExports } from "node:module";
      const { spawn } = cp;
      cp.spawn = (cmd, args, options) => spawn(cmd, args, {
        ...options,
        stdio: Array.isArray(options.stdio)
          ? options.stdio.map((mode, fd) => mode === "pipe" && ${side === "input" ? "fd === 0" : "fd > 0"} ? "ignore" : mode)
          : options.stdio,
      });
      syncBuiltinESMExports();
    `);
    const extractor = path.join(tmp, "extract.mjs");
    fs.writeFileSync(extractor, `
      import fs from "node:fs";
      process.stdout.write(fs.readFileSync("facts.json"));
    `);
    const result = spawnSync(
      process.execPath,
      ["--import", pathToFileURL(preload).href, entry, path.join(clean, "Clean.lean"), "main", "--out", out],
      {
        env: { ...process.env, TMPDIR: tmp, STATECHART_LEAN_EXTRACT_CMD: extractor, STATECHART_LEAN_REPLAY: "" },
        encoding: "utf8",
        timeout: 15_000,
      },
    );
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(fs.readdirSync(tmp).sort(), ["closed-pipes.mjs", "extract.mjs", "out"]);
    for (const name of ["report.md", "proof.mmd", "lemmas.mmd", "facts.json"])
      assert.deepEqual(fs.readFileSync(path.join(out, name)), fs.readFileSync(path.join(clean, name)));
  });
}
