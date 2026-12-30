import { readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";

const scripts = new URL(".", import.meta.url).href;
registerHooks({
  load(url, context, nextLoad) {
    if (
      !url.startsWith(scripts) ||
      !url.endsWith(".ts") ||
      url.slice(scripts.length).split("/").includes("node_modules")
    )
      return nextLoad(url, context);
    const source = stripTypeScriptTypes(readFileSync(new URL(url), "utf8"));
    return { format: "module", source, shortCircuit: true };
  },
});
