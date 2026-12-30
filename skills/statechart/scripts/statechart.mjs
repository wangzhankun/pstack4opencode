if (import.meta.url.includes("/node_modules/")) {
  const loader = new URL("./register.mjs", import.meta.url);
  await import(loader);
  process.execArgv.push("--import", loader.href);
}

await import("./statechart.ts");
