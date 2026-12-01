import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { row } from "./preflight.ts";

export type Row = Record<string, unknown>;
export const sourceRevision = "1d6a1de8e8ce8767e306077fbf509654177d1eca";
export const candidateRevision = "853c4820af50fd5a1e4b12713abf6def8c9d5d1d";
export const managedPaths = [
  ".github/workflows/docs-protocol.yml",
  ".node-version",
  "architecture/foundation/docs-consumer-integration.json",
  "architecture/foundation/docs-protocol-managed-state.json",
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
] as const;
export const preservedManagedPaths = managedPaths.filter(
  (path) => !["package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml"].includes(path),
);
export const directPackages = {
  "@agent-teams/docs-protocol": "0.7.0",
  "@agent-teams/docs-protocol-agent-teams": "0.9.0",
  "@agent-teams/engineering-foundation": "4.2.1",
};
export const managedPackages = {
  "@agent-teams/repository-mutation": "0.5.2",
  "@agent-teams/document-authoring": "0.3.9",
  ...directPackages,
};
export const pgTests = [
  "immutable manifests survive PostgreSQL restart, reject path authority and enforce forced RLS/current authorization",
  "Manifest transactions and migrations survive termination of their checked-out PostgreSQL backend",
] as const;
export function text(value: unknown): string {
  assert(typeof value === "string" && value.length > 0);
  return value;
}
export function rows(value: unknown): Row[] {
  assert(Array.isArray(value));
  return value.map(row);
}
export function json(bytes: Buffer): Row {
  const value: unknown = JSON.parse(bytes.toString("utf8"));
  return row(value);
}
export function pathName(value: unknown): string {
  const path = text(value);
  assert(!path.startsWith("/") && !/[\\\0\r\n]/u.test(path));
  assert(path.split("/").every((part) => part.length > 0 && part !== "." && part !== ".."));
  assert(
    !path.split("/").some((part) => [".git", "node_modules", ".agent-teams-local"].includes(part)),
  );
  return path;
}
export function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}
export function metadata(bytes: Buffer, mode: string): Row {
  assert(["100600", "100644", "100755"].includes(mode));
  return {
    bytes: bytes.length,
    sha256: sha256(bytes),
    gitBlob: createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex"),
    mode,
  };
}
export function image(bytes: Buffer, mode: string, expected: unknown): void {
  assert.deepEqual(metadata(bytes, mode), row(expected));
}
export function reconcilePackage(candidateBytes: Buffer, actualCBytes: Buffer): Buffer {
  const candidate = json(candidateBytes),
    actual = json(actualCBytes);
  assert.equal(candidate["packageManager"], "pnpm@11.18.0");
  assert.equal(actual["packageManager"], "pnpm@11.20.0");
  assert.equal(row(actual["engines"])["pnpm"], "11.20.0");
  assert.equal(row(candidate["engines"])["node"], row(actual["engines"])["node"]);
  const result = structuredClone(candidate),
    dependencies = row(result["devDependencies"]);
  for (const [name, version] of Object.entries(directPackages)) {
    assert.equal(row(actual["devDependencies"])[name], version);
    assert(typeof dependencies[name] === "string");
    dependencies[name] = version;
  }
  assert.equal(dependencies["@agent-teams/feature-module-standard"], "0.4.3");
  assert.equal(dependencies["stack-toolchain"], "0.3.1");
  result["packageManager"] = actual["packageManager"];
  row(result["engines"])["pnpm"] = row(actual["engines"])["pnpm"];
  return Buffer.from(JSON.stringify(result, null, 2) + "\n");
}
// Exact, byte-preserving replacement of this candidate's five owned exclusions.
// The real C output supplies every selected version; no managed projector runs here.
export function reconcileWorkspace(candidateBytes: Buffer, actualCBytes: Buffer): Buffer {
  let candidate = candidateBytes.toString("utf8");
  const actual = actualCBytes.toString("utf8");
  assert.equal(candidate.split("minimumReleaseAgeExclude:\n").length, 2);
  assert.equal(actual.split("minimumReleaseAgeExclude:\n").length, 2);
  for (const [name, version] of Object.entries(managedPackages)) {
    const prefix = `  - "${name}@`,
      selected = `${prefix}${version}"`;
    const cLines = actual.split("\n").filter((line) => line.startsWith(prefix));
    const hostLines = candidate.split("\n").filter((line) => line.startsWith(prefix));
    assert.deepEqual(cLines, [selected], `C managed exclusion differs: ${name}`);
    assert.equal(hostLines.length, 1, `Candidate managed exclusion is ambiguous: ${name}`);
    const original = text(hostLines[0]);
    assert.match(original.slice(prefix.length), /^[0-9]+\.[0-9]+\.[0-9]+"$/u);
    candidate = candidate.replace(original, selected);
  }
  return Buffer.from(candidate);
}
export function retarget(bytes: Buffer, change: Row): Buffer {
  const mode = text(row(change["before"])["mode"]);
  image(bytes, mode, change["before"]);
  let result = bytes.toString("utf8");
  for (const replacement of rows(change["replacements"])) {
    const before = text(replacement["before"]),
      after = text(replacement["after"]);
    assert(Number.isSafeInteger(replacement["count"]) && Number(replacement["count"]) > 0);
    assert.equal(result.split(before).length - 1, replacement["count"]);
    result = result.replaceAll(before, after);
  }
  const output = Buffer.from(result);
  image(output, mode, change["after"]);
  return output;
}
export function lifecycle(summary: Row, binding: Row, run: Row, identity: Row): void {
  assert.equal(summary["scope"], "physical-managed-lifecycle");
  assert.equal(summary["outcome"], "passed");
  assert.deepEqual(summary["run"], run);
  assert.equal(summary["authorityRevision"], row(binding["executionAuthority"])["revision"]);
  assert.equal(row(summary["source"])["revision"], sourceRevision);
  assert.equal(row(summary["source"])["tree"], row(binding["consumer"])["sourceTree"]);
  assert.deepEqual(row(summary["source"])["consumer"], identity);
  assert.deepEqual(row(summary["runtimes"])["consumerIdentity"], identity);
  assert.deepEqual(summary["candidate"], binding["candidate"]);
  assert.equal(summary["candidateImported"], false);
  const phases = row(summary["phases"]),
    a = row(phases["A"]),
    b = row(phases["B"]);
  assert(Number.isSafeInteger(a["faultExitCode"]) && a["faultExitCode"] !== 0);
  assert.equal(row(row(a["resume"])["receipt"])["outcome"], "already-satisfied");
  for (const phase of [a, b]) {
    assert.equal(phase["inventoryRestored"], true);
  }
  for (const result of [a["restore"], b["committedRestore"]]) {
    assert.equal(row(result)["outcome"], "restored");
    assert.deepEqual(row(result)["issues"], []);
  }
  assert.match(text(b["targetCommit"]), /^[0-9a-f]{40}$/u);
  assert.match(text(b["targetTree"]), /^[0-9a-f]{40}$/u);
  for (const phase of [b, row(phases["C"])]) {
    const result = row(phase["finalize"]),
      receipt = row(result["receipt"]);
    assert.equal(result["outcome"], "upgraded");
    assert.deepEqual(result["issues"], []);
    assert.equal(receipt["outcome"], "applied");
    assert.equal(receipt["planDigest"], phase["planDigest"]);
    const operations = rows(receipt["operations"]);
    assert.deepEqual(operations.map((operation) => text(operation["path"])).toSorted(), [
      ...managedPaths,
    ]);
    assert(operations.every((operation) => operation["outcome"] === "replaced"));
  }
}
export function passedPostgresTap(tap: string): void {
  for (const name of pgTests) {
    assert.equal(
      tap.split("\n").filter((line) => /^ok [0-9]+ - /u.test(line) && line.endsWith(name)).length,
      1,
    );
  }
  assert(!/^not ok|# (SKIP|TODO)/mu.test(tap));
  for (const expected of [
    "# tests 2",
    "# pass 2",
    "# fail 0",
    "# cancelled 0",
    "# skipped 0",
    "# todo 0",
  ]) {
    assert.equal(tap.split("\n").filter((line) => line === expected).length, 1);
  }
}
