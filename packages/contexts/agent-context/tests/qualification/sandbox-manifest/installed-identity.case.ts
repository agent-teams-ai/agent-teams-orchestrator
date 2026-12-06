import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, parse, sep } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const versions = {
  "@agent-teams/agent-context": "0.0.0",
  "@get-modular/core": "0.8.0",
  "@get-modular/assembly": "0.8.0",
  "@get-modular/resources": "0.2.2",
  "@get-modular/observation": "0.2.1",
  "@get-modular/conformance": "0.5.2",
  "@get-modular/effect": "0.1.1",
  effect: "4.1.4",
  pg: "8.23.1",
};
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
async function owningManifest(entry: string, name: string) {
  for (let directory = dirname(entry); directory !== parse(directory).root; directory = dirname(directory)) {
    try {
      const path = join(directory, "package.json");
      const source = await readFile(path);
      const metadata: unknown = JSON.parse(source.toString("utf8"));
      if (isRecord(metadata) && metadata["name"] === name) {
        return { path, source, metadata };
      }
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) {
        throw error;
      }
    }
  }
  assert.fail(`No installed package owner for ${name}`);
}

await test("installed foundation public roots use one exact physical peer identity per independent Host", async () => {
  assert.equal(process.env.TEST_INSTALLED_MANIFEST_HOST, "1");
  const root = await realpath(process.cwd());
  const identities: Record<string, { readonly entry: string; readonly manifest: string; readonly manifestSha256: string }> = {};
  for (const [name, version] of Object.entries(versions)) {
    const entry = await realpath(fileURLToPath(import.meta.resolve(name)));
    assert.ok(entry.startsWith(`${join(root, "node_modules")}${sep}`), `${name} resolved outside its independently installed Host`);
    const manifest = await owningManifest(entry, name);
    assert.equal(manifest.metadata["version"], version);
    identities[name] = { entry, manifest: manifest.path, manifestSha256: createHash("sha256").update(manifest.source).digest("hex") };
  }
  const hostRequire = createRequire(import.meta.url);
  for (const [consumer, peer] of [
    ["@agent-teams/agent-context", "pg"],
    ["@get-modular/assembly", "@get-modular/core"],
    ["@get-modular/conformance", "@get-modular/core"],
    ["@get-modular/conformance", "@get-modular/assembly"],
    ["@get-modular/conformance", "@get-modular/resources"],
    ["@get-modular/observation", "@get-modular/resources"],
    ["@get-modular/effect", "@get-modular/assembly"],
    ["@get-modular/effect", "@get-modular/core"],
    ["@get-modular/effect", "effect"],
  ] as const) {
    const identity = identities[consumer];
    assert.ok(identity);
    const consumerRequire = createRequire(identity.manifest);
    assert.equal(await realpath(consumerRequire.resolve(peer)), await realpath(hostRequire.resolve(peer)), `${consumer} resolved another physical ${peer}`);
  }
  await writeFile(join(root, "qualification-receipt.json"), `${JSON.stringify({
    schemaVersion: 1,
    artifactSha256: createHash("sha256").update(await readFile(join(root, "artifacts/agent-context.tgz"))).digest("hex"),
    frozenLockSha256: createHash("sha256").update(await readFile(join(root, "pnpm-lock.yaml"))).digest("hex"),
    node: process.version,
    identities,
  }, null, 2)}\n`);
});
