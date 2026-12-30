import { type ChildProcess, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

type Command = {
  file: string;
  args: string[];
  cwd: string;
  env: NodeJS.ProcessEnv;
  signal?: AbortSignal;
};

export async function runToFiles({ file, args, cwd, env, signal, out }: Command & { out: string }) {
  signal?.throwIfAborted();
  const files = [`${out}.stdout`, `${out}.stderr`];
  const fds: number[] = [];
  let child: ChildProcess;
  try {
    for (const file of files) fds.push(fs.openSync(file, "w"));
    child = spawn(file, args, { cwd, env, stdio: ["ignore", ...fds], windowsHide: true });
  } finally {
    for (const fd of fds) fs.closeSync(fd);
  }
  const abort = () => child.kill("SIGKILL");
  signal?.addEventListener("abort", abort, { once: true });
  let error: Error | undefined;
  try {
    const status = await new Promise<number | null>((resolve) => {
      child.on("error", (e) => {
        error = e;
        if (child.pid === undefined) resolve(null);
      });
      child.on("close", resolve);
    });
    return { status: error ? null : status, error, files };
  } finally {
    signal?.removeEventListener("abort", abort);
  }
}

export async function runChild(command: Command) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "statechart-command-"));
  try {
    const { status, error, files } = await runToFiles({ ...command, out: path.join(dir, "output") });
    return {
      status,
      error,
      stdout: fs.readFileSync(files[0], "utf8"),
      stderr: fs.readFileSync(files[1], "utf8"),
    };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
