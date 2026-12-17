// @playzip/cli (bundled with @playzip/authoring and @playzip/protocol)

// src/vite-build.ts
var [entry, source] = process.argv.slice(2);
if (!entry) throw new Error("usage: vite-build.ts <vite entry URL> <source 0|1>");
var vite = await import(entry);
var conditions = vite.defaultClientConditions ?? ["module", "browser", "development|production"];
await vite.build({
  clearScreen: false,
  logLevel: "warn",
  // The config loads in this Node (started with --conditions=p2freestyle-source), so it can import
  // the repository's packages (@playzip/vite-plugin) from their source too.
  ...source === "1" ? { configLoader: "native", resolve: { conditions: ["p2freestyle-source", ...conditions] } } : {}
});
