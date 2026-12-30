import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { resolveModels } from "./models.mjs";

const config = process.env.XDG_CONFIG_HOME || join(homedir(), ".config");
const file = process.argv[2] ?? join(config, "opencode", "pstack-models.json");
try {
  const preferences = JSON.parse(readFileSync(file, "utf8"));
  const query = new URLSearchParams({ "location[directory]": process.cwd() });
  const catalog = execFileSync("opencode", ["api", "get", `/api/model?${query}`], {
    encoding: "utf8", maxBuffer: 16 * 1024 * 1024,
  });
  const models = JSON.parse(catalog).data;
  if (!Array.isArray(models) || !models.length) throw new Error("OpenCode returned no models. Check project readiness.");
  console.log(JSON.stringify(resolveModels(preferences, models), null, 2));
} catch (error) {
  console.error(file, error.message);
  process.exitCode = 1;
}
