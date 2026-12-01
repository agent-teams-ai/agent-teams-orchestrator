import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstat, readFile, readdir, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { callable, row } from "./preflight-contract.ts";

const digest = (bytes: Buffer): string =>
  "sha256:" + createHash("sha256").update(bytes).digest("hex");
function text(value: unknown): string {
  assert(typeof value === "string" && value.length > 0);
  return value;
}
async function json(path: string): Promise<unknown> {
  const value: unknown = JSON.parse(await readFile(path, "utf8"));
  return value;
}
async function files(root: string, prefix = ""): Promise<string[]> {
  const result: string[] = [];
  for (const entry of await readdir(join(root, prefix), { withFileTypes: true })) {
    const name = prefix ? prefix + "/" + entry.name : entry.name;
    assert(!entry.isSymbolicLink(), "Published package census cannot contain aliases");
    if (entry.isDirectory()) {
      result.push(...(await files(root, name)));
    } else {
      assert(entry.isFile());
      result.push(name);
    }
  }
  return result.toSorted();
}
async function node(path: string, version: string): Promise<unknown> {
  assert.equal(await realpath(path), path);
  assert((await lstat(path)).isFile());
  const observed: unknown = JSON.parse(
    execFileSync(
      path,
      [
        "-p",
        "JSON.stringify({node:process.versions.node,platform:process.platform,architecture:process.arch})",
      ],
      { encoding: "utf8" },
    ),
  );
  assert.deepEqual(observed, { node: version, platform: "linux", architecture: "x64" });
  return { ...row(observed), path, sha256: digest(await readFile(path)) };
}
async function run(): Promise<void> {
  assert.equal(process.argv.length, 2);
  const tooling = await realpath(text(process.env["TOOLING"]));
  const require = createRequire(join(tooling, "package.json"));
  const adapter = dirname(require.resolve("@agent-teams/docs-protocol-agent-teams/package.json"));
  const kernel = dirname(require.resolve("@agent-teams/repository-mutation/package.json"));
  assert.equal(adapter, await realpath(adapter));
  assert.equal(kernel, await realpath(kernel));
  const lock = row(await json(join(tooling, "package-lock.json")));
  const packages = row(lock["packages"]);
  const censusBytes = await readFile(
    new URL("inputs/published-runtime-census.json", import.meta.url),
  );
  assert.equal(
    digest(censusBytes),
    "sha256:bed15763d69a54276b4fc5ac7a684b025c3c32170eac9a0bbc860489f1e36595",
  );
  const census: unknown = JSON.parse(censusBytes.toString("utf8"));
  assert(Array.isArray(census) && census.length === 2);
  for (const [index, root] of [adapter, kernel].entries()) {
    const expected = row(census[index]),
      manifest = row(await json(join(root, "package.json")));
    const name =
      index === 0 ? "@agent-teams/docs-protocol-agent-teams" : "@agent-teams/repository-mutation";
    const version = index === 0 ? "0.9.0" : "0.5.2";
    assert.equal(manifest["name"], name);
    assert.equal(manifest["version"], version);
    const entry = row(packages["node_modules/" + name]);
    assert.equal(entry["version"], version);
    assert.equal(entry["integrity"], expected["integrity"]);
    const expectedFiles = expected["files"];
    assert(Array.isArray(expectedFiles));
    assert.equal(expectedFiles.length, index === 0 ? 582 : 353);
    assert.deepEqual(
      await files(root),
      expectedFiles.map((file: unknown) => text(row(file)["path"])).toSorted(),
    );
    for (const file of expectedFiles.map(row)) {
      const path = text(file["path"]);
      assert(
        !path.startsWith("/") && path.split("/").every((part) => part.length > 0 && part !== ".."),
      );
      const bytes = await readFile(join(root, path));
      assert.equal(bytes.length, file["bytes"]);
      assert.equal(digest(bytes), "sha256:" + text(file["sha256"]));
    }
  }
  const docs = dirname(require.resolve("@agent-teams/docs-protocol/package.json"));
  assert.equal(row(await json(join(docs, "package.json")))["version"], "0.7.0");
  for (const owner of [adapter, docs]) {
    const ownerRequire = createRequire(join(owner, "package.json"));
    assert.equal(
      row(await json(ownerRequire.resolve("typescript/package.json")))["version"],
      "7.0.2",
    );
  }
  // Metadata and all published package files are checked before importing the kernel.
  const api: unknown = await import(pathToFileURL(join(kernel, "dist/index.js")).href);
  const compute = row(api)["computeInstalledArtifactBuildIdentity"];
  assert(callable(compute));
  const controllerIdentity: unknown = await compute({
    packageRoot: adapter,
    roots: ["dist", "assets", "schemas"],
  });
  const kernelIdentity: unknown = await compute({
    packageRoot: kernel,
    roots: ["dist", "schemas"],
  });
  assert.match(text(controllerIdentity), /^sha256:[0-9a-f]{64}$/u);
  assert.equal(
    kernelIdentity,
    "sha256:89c1df01b0fd3ea5d8db6adf51fa65a92f8509aaffde78217cb31a2c9084e8e1",
  );
  const mode = text(process.env["ORCH_EXECUTION_MODE"]);
  assert(["physical", "producer"].includes(mode));
  const producer = mode === "producer";
  const root = text(process.env[producer ? "PRODUCER_CHECKOUT" : "CONSUMER"]),
    physical = await lstat(root, { bigint: true });
  assert(physical.isDirectory() && (await realpath(root)) === root);
  const corepack = await realpath(text(process.env["COREPACK"]));
  assert.equal(row(packages["node_modules/corepack"])["version"], "0.36.0");
  console.log(
    JSON.stringify({
      scope: producer ? "INERT_PUBLISHED_RUNTIME_INPUTS" : "PHYSICAL_LIFECYCLE_RUNTIME_INPUTS",
      node24: await node(text(process.env["NODE24"]), "24.22.3"),
      node26: await node(text(process.env["NODE26"]), "26.12.1"),
      corepack: {
        version: "0.36.0",
        entrypoint: corepack,
        sha256: digest(await readFile(corepack)),
        integrity: row(packages["node_modules/corepack"])["integrity"],
      },
      controllerBuildIdentity: controllerIdentity,
      kernelBuildIdentity: kernelIdentity,
      [producer ? "producerCheckoutIdentity" : "consumerIdentity"]: {
        root,
        device: String(physical.dev),
        inode: String(physical.ino),
        birthtimeNs: String(physical.birthtimeNs),
      },
      publishedRuntimeCensusSha256: digest(censusBytes),
    }),
  );
}
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void run();
}
