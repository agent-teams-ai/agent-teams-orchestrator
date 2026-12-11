import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { cp, mkdir, readFile, readdir, realpath, symlink, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const qualificationRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const packageRoot = resolve(qualificationRoot, "../..");
const repositoryRoot = resolve(packageRoot, "../../..");
const packetRoot = join(qualificationRoot, "sandbox-manifest");
const compiler = resolve(repositoryRoot, "node_modules/typescript/bin/tsc");
const consumerPackage = "packages/contexts/agent-context";
const consumerPacket = `${consumerPackage}/tests/qualification/sandbox-manifest`;
const postgresFixture = "tests/features/sandbox-manifest/pg-fixture.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function record(value: unknown): Record<string, unknown> {
  assert.ok(isRecord(value));
  return value;
}
function run(args: readonly string[], cwd: string): string {
  const result = spawnSync(process.execPath, [...args], {
    cwd, encoding: "utf8", timeout: 180_000, maxBuffer: 4 * 1024 * 1024,
  });
  if (result.error !== undefined) {
    throw result.error;
  }
  const context = JSON.stringify({ command: [process.execPath, ...args], cwd, status: result.status, signal: result.signal });
  if (result.status !== 0) {
    process.stderr.write(`${context}\n${result.stdout}\n${result.stderr}`);
  }
  assert.equal(result.status, 0, context);
  return result.stdout;
}
function pnpm(args: readonly string[], cwd: string): string {
  const cli = process.env.npm_execpath;
  assert.ok(cli, "Run this qualification through the owning pinned pnpm command");
  return run([cli, ...args], cwd);
}

/** Pack the unchanged existing public Manifest implementation using its native prepack. */
export async function packManifest(destination: string): Promise<string> {
  await mkdir(destination, { recursive: true });
  const output = pnpm(["pack", "--json", "--pack-destination", destination], packageRoot);
  const marker = output.lastIndexOf("\n{");
  const jsonStart = output.startsWith("{") ? 0 : marker < 0 ? -1 : marker + 1;
  assert.ok(jsonStart >= 0, output);
  const packed = record(JSON.parse(output.slice(jsonStart)));
  const files = packed["files"];
  assert.ok(Array.isArray(files));
  const names = files.map((file: unknown) => record(file)["path"]);
  assert.ok(names.includes("dist/features/sandbox-manifest/composition/feature-module-factory.js"));
  assert.ok(names.includes("dist/features/sandbox-manifest/composition/feature-module-factory.d.ts"));
  assert.equal(names.some((path) => typeof path === "string" && path.startsWith("src/")), false);
  const filename = packed["filename"];
  assert.equal(typeof filename, "string");
  if (typeof filename !== "string") {
    assert.fail("The native pack result has no filename");
  }
  return resolve(destination, filename);
}

/** Materialize this fixed private TEST cohort; the caller still owns its Host and execution. */
export async function materializeManifestConsumer(root: string, artifact: string): Promise<void> {
  await mkdir(join(root, consumerPacket), { recursive: true });
  await mkdir(join(root, "artifacts"), { recursive: true });
  await cp(artifact, join(root, "artifacts/agent-context.tgz"));
  for (const name of await readdir(packetRoot)) {
    if (name.endsWith(".ts") && !name.endsWith(".test.ts")) {
      await cp(join(packetRoot, name), join(root, consumerPacket, name));
    }
  }
  await mkdir(dirname(join(root, consumerPackage, postgresFixture)), { recursive: true });
  await cp(join(packageRoot, postgresFixture), join(root, consumerPackage, postgresFixture));
  await cp(join(packetRoot, "consumer-package.json"), join(root, "package.json"));
  const lockTemplate = await readFile(join(packetRoot, "consumer-lock.yaml"), "utf8");
  const artifactIntegrity = `sha512-${createHash("sha512").update(await readFile(artifact)).digest("base64")}`;
  const entry = "  '@agent-teams/agent-context@file:artifacts/agent-context.tgz':\n    resolution: {integrity: ";
  const suffix = ", tarball: file:artifacts/agent-context.tgz}";
  const start = lockTemplate.indexOf(entry);
  assert.notEqual(start, -1, "The private consumer lock must contain one local package resolution");
  assert.equal(lockTemplate.indexOf(entry, start + entry.length), -1, "The private consumer lock must contain exactly one local package resolution");
  const integrityStart = start + entry.length;
  const end = lockTemplate.indexOf(suffix, integrityStart);
  assert.ok(end > integrityStart, "The local package resolution must contain a tarball integrity");
  const lock = `${lockTemplate.slice(0, integrityStart)}${artifactIntegrity}${lockTemplate.slice(end)}`;
  assert.ok(
    lock.includes(`resolution: {integrity: ${artifactIntegrity}, tarball: file:artifacts/agent-context.tgz}`),
    "The private consumer lock must bind the exact locally packed artifact",
  );
  await writeFile(join(root, "pnpm-lock.yaml"), lock);
  await cp(join(packetRoot, "consumer-workspace.yaml"), join(root, "pnpm-workspace.yaml"));
  const patch = "patches/@mikro-orm__core@7.2.13.patch";
  await mkdir(join(root, "patches"), { recursive: true });
  await cp(join(repositoryRoot, patch), join(root, patch));
  const metadata = record(JSON.parse(await readFile(resolve(repositoryRoot, "node_modules/typescript/package.json"), "utf8")));
  assert.equal(metadata["version"], "7.0.2");
  const config = record(JSON.parse(run([compiler, "--project", "tsconfig.test.json", "--showConfig"], packageRoot)));
  const compilerOptions = record(config["compilerOptions"]);
  assert.equal(compilerOptions["strict"], true);
  await writeFile(join(root, "tsconfig.json"), `${JSON.stringify({
    compilerOptions: { ...compilerOptions, rootDir: ".", noEmit: true }, include: [`${consumerPackage}/tests/**/*.ts`],
  }, null, 2)}\n`);
}

/** Use the owning native store, retain the frozen lock, and typecheck installed public exports. */
export async function installManifestConsumer(root: string): Promise<void> {
  const store = await realpath(pnpm(["store", "path"], packageRoot).trim());
  const before = await readFile(join(root, "pnpm-lock.yaml"), "utf8");
  const artifactIntegrity = `sha512-${createHash("sha512").update(await readFile(join(root, "artifacts/agent-context.tgz"))).digest("base64")}`;
  assert.ok(before.includes(artifactIntegrity), "The frozen lock must bind the exact local package artifact");
  const artifacts: unknown = JSON.parse(await readFile(join(packetRoot, "public-artifacts.json"), "utf8"));
  assert.ok(Array.isArray(artifacts));
  for (const artifact of artifacts) {
    const integrity = record(artifact)["integrity"];
    assert.equal(typeof integrity, "string");
    if (typeof integrity !== "string") {
      assert.fail("The selected registry artifact has no integrity");
    }
    assert.ok(before.includes(integrity), "The frozen consumer lock omitted a reviewed registry archive");
  }
  pnpm(["install", "--frozen-lockfile", "--offline", "--ignore-scripts", "--strict-peer-dependencies", "--store-dir", store], root);
  assert.equal(await readFile(join(root, "pnpm-lock.yaml"), "utf8"), before);
  // Resolve fixture metadata through the exact installed package instance used by the Host.
  const installedPackage = await realpath(join(root, "node_modules/@agent-teams/agent-context"));
  await symlink(
    join(installedPackage, "dist"),
    join(root, consumerPackage, "dist"),
    process.platform === "win32" ? "junction" : "dir",
  );
  run([compiler, "--project", join(root, "tsconfig.json"), "--pretty", "false"], root);
}
