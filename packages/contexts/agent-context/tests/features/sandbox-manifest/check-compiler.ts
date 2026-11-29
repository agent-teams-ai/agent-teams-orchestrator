import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

// Inspect only metadata before the scoped package's first compiler invocation.
const fromPackage = createRequire(resolve("packages/contexts/agent-context/package.json"));
const compilerPath = fromPackage.resolve("typescript/package.json");
const compiler: unknown = JSON.parse(readFileSync(compilerPath, "utf8"));
assert.ok(
  compiler !== null &&
  typeof compiler === "object" &&
  "version" in compiler &&
  typeof compiler.version === "string",
);
assert.equal(compiler.version, "7.0.2");
process.stdout.write(JSON.stringify({ compilerPath, version: compiler.version }) + "\n");
