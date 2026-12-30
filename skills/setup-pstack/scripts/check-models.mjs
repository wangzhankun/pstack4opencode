import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const single = new Set(["feature", "refactoring", "bug-fix", "perf-issue", "hillclimb", "judgment and prose", "swarm workers"]);
const panels = new Set(["arena runners", "arena cross-judge pool", "interrogate reviewers"]);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function resolveChoice(role, choice, catalog) {
  if (!isObject(choice) || Object.keys(choice).some(key => key !== "model" && key !== "variant")) {
    throw new Error(`${role} expects a model preference object`);
  }
  if (Object.keys(choice).length === 0) return null;
  if (typeof choice.model !== "string" || !/^[^\s/#]+\/[^\s#]+(?:#[^\s#]+)?$/.test(choice.model)) {
    throw new Error(`${role} requires provider/model or provider/model#variant`);
  }
  const [id, suffix] = choice.model.split("#");
  if (suffix && "variant" in choice && choice.variant !== suffix) {
    throw new Error(`${role} has conflicting variants`);
  }
  const model = catalog.find(m => m.enabled && `${m.providerID}/${m.id}` === id);
  if (!model) throw new Error(`${role} model ${id} is unavailable`);
  const variant = suffix ?? choice.variant;
  if (variant === undefined) return id;
  if (!model.variants.some(v => v.id === variant)) throw new Error(`${role} variant is unavailable for ${id}`);
  return `${id}#${variant}`;
}

export function resolveModels(preferences, catalog) {
  if (!isObject(preferences)) throw new Error("Expected an object keyed by pstack role");
  return Object.fromEntries(Object.entries(preferences).map(([role, value]) => {
    if (single.has(role)) return [role, resolveChoice(role, value, catalog)];
    if (!panels.has(role)) throw new Error(`Unknown pstack role ${role}`);
    if (!Array.isArray(value)) throw new Error(`${role} expects an array`);
    return [role, value.map((choice, i) => resolveChoice(`${role}[${i}]`, choice, catalog))];
  }));
}

if (import.meta.main) {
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
}
