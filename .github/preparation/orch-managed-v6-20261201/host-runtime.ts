import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, readdir, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { json, passedPostgresTap, sha256, text, type Row } from "./host-contract.ts";
import { callable, row } from "./preflight-contract.ts";

const owners = {
  "@agent-teams/engineering-foundation": "4.2.1",
  "@agent-teams/docs-protocol": "0.7.0",
  "@agent-teams/docs-protocol-agent-teams": "0.9.0",
  "@agent-teams/feature-module-standard": "0.4.3",
  "stack-toolchain": "0.3.1",
};
async function manifest(path: string): Promise<Row> {
  return json(await readFile(path));
}
async function ownership(): Promise<void> {
  const root = text(process.env["E2E_CONSUMER"]),
    tooling = text(process.env["TOOLING"]);
  assert.equal(root, text(process.env["GITHUB_WORKSPACE"]) + "/consumer");
  assert.equal(await realpath(root), root);
  assert(["26.12.1", "24.22.3"].includes(process.versions.node));
  const require = createRequire(join(root, "package.json"));
  const compilerPath = await realpath(require.resolve("typescript/package.json"));
  assert(compilerPath.startsWith(root + "/node_modules/"));
  assert.equal((await manifest(compilerPath))["version"], "7.0.2");
  const rootTypes = await realpath(require.resolve("@types/node/package.json"));
  assert(rootTypes.startsWith(root + "/node_modules/"));
  assert.equal((await manifest(rootTypes))["version"], "26.6.5");
  const observed: Row[] = [];
  for (const [name, version] of Object.entries(owners)) {
    const path = await realpath(require.resolve(name + "/package.json"));
    assert(path.startsWith(root + "/node_modules/"));
    const value = await manifest(path),
      local = createRequire(path);
    assert.equal(value["version"], version);
    const compiler = await realpath(local.resolve("typescript/package.json"));
    assert.equal((await manifest(compiler))["version"], "7.0.2");
    assert.equal(compiler, compilerPath);
    if (name === "@agent-teams/engineering-foundation") {
      const dependencies = row(value["dependencies"]);
      assert.equal(dependencies["@types/node"], "24.13.3");
      assert.equal(dependencies["@microsoft/api-extractor"], undefined);
      assert.throws(() => local.resolve("@microsoft/api-extractor/package.json"), {
        code: "MODULE_NOT_FOUND",
      });
      const foundationTypes = await realpath(local.resolve("@types/node/package.json"));
      assert.notEqual(foundationTypes, rootTypes);
      assert.equal((await manifest(foundationTypes))["version"], "24.13.3");
    }
    observed.push({ name, version, packageManifest: path, compiler });
  }
  const store = join(root, "node_modules/.pnpm"),
    entries = await readdir(store);
  assert.deepEqual(
    entries.filter((entry) => entry.startsWith("typescript@")),
    ["typescript@7.0.2"],
  );
  const parserOwners = entries.filter((entry) =>
    entry.startsWith("@typescript-eslint+typescript-estree@"),
  );
  for (const owner of parserOwners) {
    const path = join(
      store,
      owner,
      "node_modules/@typescript-eslint/typescript-estree/package.json",
    );
    const compiler = await realpath(createRequire(path).resolve("typescript/package.json"));
    assert.equal(compiler, compilerPath);
    assert.equal((await manifest(compiler))["version"], "7.0.2");
  }
  // Resolve only the published public qualification entrypoint after metadata checks.
  const controllerRequire = createRequire(join(tooling, "package.json"));
  const adapterPath = controllerRequire.resolve(
    "@agent-teams/docs-protocol-agent-teams/package.json",
  );
  const adapter = await manifest(adapterPath);
  assert.equal(adapter["version"], "0.9.0");
  const publicEntry = text(row(row(adapter["exports"])["./qualification"])["import"]);
  assert.equal(publicEntry, "./dist/qualification/index.js");
  const api: unknown = await import(pathToFileURL(join(dirname(adapterPath), publicEntry)).href);
  const observe = row(api)["observeDocsProtocolQualificationV3Lockfile"];
  assert(callable(observe));
  const profile = await manifest(
    join(root, "architecture/foundation/docs-consumer-integration.json"),
  );
  const lock = await readFile(join(root, "pnpm-lock.yaml"));
  assert.equal(sha256(lock), "77a24b55d77260ef73c39eeee692ac4be72155a32967d0696a75c97af16cbe2d");
  const result: unknown = await observe({ profile, lockfileBytes: lock });
  const closureDigest = row(result)["runtimeClosureDigest"];
  assert.equal(
    closureDigest,
    "sha256:938fba792075fc24c8f276023107110ef59358a36e16ee16a607ba0fb7589325",
  );
  const postgres = text(process.env["TEST_POSTGRES_BIN"]);
  assert.equal(postgres, "/usr/lib/postgresql/16/bin");
  assert.equal(process.env["RUN_CONTEXT_OBSERVATION_PG"], "1");
  const postgresVersion = execFileSync(join(postgres, "postgres"), ["--version"], {
    encoding: "utf8",
  }).trim();
  assert.match(postgresVersion, /^postgres \(PostgreSQL\) 16\.[0-9]+(?:\s|$)/u);
  console.log(
    JSON.stringify({
      scope: "ACTUAL_INSTALLED_HOST_OWNERSHIP",
      nodeVersion: process.versions.node,
      compiler: "7.0.2",
      rootTypes: "26.6.5",
      foundationTypes: "24.13.3",
      owners: observed,
      embeddedParserOwners: parserOwners,
      closureDigest,
      lockSha256: sha256(lock),
      postgresVersion,
      managedReceiptCreated: false,
      candidatePublished: false,
    }),
  );
}
async function main(): Promise<void> {
  assert(process.argv.length === 3 || process.argv.length === 4);
  if (process.argv[2] === "ownership") {
    assert.equal(process.argv.length, 3);
    await ownership();
  } else {
    assert.equal(process.argv[2], "postgres-proof");
    const path = text(process.argv[3]);
    assert.equal(await realpath(path), path);
    const bytes = await readFile(path);
    passedPostgresTap(bytes.toString("utf8"));
    console.log(
      JSON.stringify({
        postgresTestsPassed: 2,
        skipped: 0,
        tapSha256: sha256(bytes),
        nodeVersion: process.versions.node,
        postgresMajor: 16,
      }),
    );
  }
}
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void main();
}
