import assert from "node:assert/strict";
import { readFile, readdir, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { row, text } from "./preflight-contract.ts";
import { sha256 } from "./host-contract.ts";

async function json(path: string): Promise<Record<string, unknown>> {
  const parsed: unknown = JSON.parse(await readFile(path, "utf8"));
  return row(parsed);
}
async function main(): Promise<void> {
  assert.equal(process.env["ORCH_EXECUTION_MODE"], "producer");
  assert.equal(process.env["RUN_CONTEXT_OBSERVATION_PG"], undefined);
  const root = text(process.env["PRODUCER_CHECKOUT"]);
  assert.equal(await realpath(root), root);
  const expectedNode = process.env["PRODUCER_LANE"] === "source-node26" ? "26.11.1" : "24.21.0";
  assert.equal(process.versions.node, expectedNode);
  const require = createRequire(join(root, "package.json"));
  const rootManifest = await json(join(root, "package.json"));
  assert.equal(rootManifest["packageManager"], "pnpm@11.18.0");
  const compiler = await realpath(require.resolve("typescript/package.json"));
  assert(compiler.startsWith(root + "/node_modules/"));
  assert.equal((await json(compiler))["version"], "7.0.2");
  const nodeTypes = await realpath(require.resolve("@types/node/package.json"));
  assert(nodeTypes.startsWith(root + "/node_modules/"));
  assert.equal((await json(nodeTypes))["version"], "26.6.5");
  const owners = [];
  for (const [name, version] of Object.entries({
    "@agent-teams/engineering-foundation": "4.0.2",
    "@agent-teams/docs-protocol": "0.6.2",
    "@agent-teams/docs-protocol-agent-teams": "0.3.2",
    "@agent-teams/feature-module-standard": "0.4.3",
    "stack-toolchain": "0.3.1",
  })) {
    const path = await realpath(require.resolve(name + "/package.json"));
    assert(path.startsWith(root + "/node_modules/"));
    assert.equal((await json(path))["version"], version);
    const local = createRequire(path);
    assert.equal((await json(local.resolve("typescript/package.json")))["version"], "7.0.2");
    if (name === "@agent-teams/engineering-foundation") {
      assert.equal(row((await json(path))["dependencies"])["@microsoft/api-extractor"], undefined);
      assert.throws(() => local.resolve("@microsoft/api-extractor/package.json"), {
        code: "MODULE_NOT_FOUND",
      });
    }
    owners.push({ name, version, manifest: path });
  }
  const store = join(root, "node_modules/.pnpm"),
    entries = await readdir(store);
  assert.deepEqual(
    entries.filter((entry) => entry.startsWith("typescript@")),
    ["typescript@7.0.2"],
  );
  for (const entry of entries.filter((name) =>
    name.startsWith("@typescript-eslint+typescript-estree@"),
  )) {
    const local = createRequire(
      join(store, entry, "node_modules/@typescript-eslint/typescript-estree/package.json"),
    );
    assert.equal((await json(local.resolve("typescript/package.json")))["version"], "7.0.2");
  }
  console.log(
    JSON.stringify({
      scope: "EXISTING_SOURCE_TOOLCHAIN_ONLY",
      nodeVersion: process.versions.node,
      nodeExecutableSha256: sha256(await readFile(process.execPath)),
      compiler: "7.0.2",
      nodeTypes: "26.6.5",
      owners,
      packageManager: "pnpm@11.18.0",
      lockSha256: sha256(await readFile(join(root, "pnpm-lock.yaml"))),
      managedGenerationUpgraded: false,
      hostQualification: false,
      postgresExecuted: false,
    }),
  );
}
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void main();
}
