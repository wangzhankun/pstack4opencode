import fs from "node:fs";
import { finished } from "node:stream/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { killGroup } from "./kill.ts";

const [parent, pid, ...dirs] = process.argv.slice(2);

if (process.platform === "win32") {
  let input = "";
  process.stdin.setEncoding("utf8").on("data", (chunk: string) => (input += chunk));
  await finished(process.stdin).catch(() => {});
  if (!input.includes("exited")) await killGroup(Number(pid));
} else {
  while (process.ppid === Number(parent)) await sleep(100);
  await killGroup(Number(pid));
}
for (const dir of dirs) fs.rmSync(dir, { recursive: true, force: true });
