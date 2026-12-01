import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstat, readFile, realpath } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  acceptedAuthority,
  assertBinding,
  assertLive,
  row,
  rows,
  text,
  sha,
  positive,
  repository,
  central,
  candidate,
  policyPath,
  registryPath,
  authorityPath,
  verifierPath,
  proofPath,
  type Row,
} from "./preflight-contract.ts";
export { acceptedAuthority, assertBinding, assertLive, row } from "./preflight-contract.ts";

const directory = new URL("./", import.meta.url);
const digest = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");
const blob = (bytes: Buffer): string =>
  createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");

async function inputs(binding: Row): Promise<void> {
  for (const [name, raw] of Object.entries(row(binding["inputs"]))) {
    assert.match(name, /^[a-z0-9-]+\.(json|yaml)$/u);
    const path = fileURLToPath(new URL("inputs/" + name, directory)),
      metadata = await lstat(path);
    assert(metadata.isFile() && metadata.nlink === 1 && (await realpath(path)) === path);
    const bytes = await readFile(path),
      expected = row(raw);
    assert.equal(bytes.length, expected["bytes"], name);
    assert.equal(digest(bytes), expected["sha256"], name);
    assert.equal(blob(bytes), expected["gitBlob"], name);
  }
  const quality: unknown = JSON.parse(
    await readFile(new URL("inputs/candidate-required-quality-tests.json", directory), "utf8"),
  );
  assert.equal(rows(row(quality)["required"]).length, 22);
  assert.deepEqual(row(quality)["exceptions"], []);
}

async function physicalCandidate(binding: Row): Promise<void> {
  const root = text(process.env["E2E_CANDIDATE"]);
  assert.equal(root, text(process.env["GITHUB_WORKSPACE"]) + "/candidate");
  assert.equal(await realpath(root), root);
  const git = (...args: string[]): string =>
    execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
  assert.equal(git("rev-parse", "HEAD"), candidate);
  assert.equal(git("rev-parse", "HEAD^{tree}"), "65e774c9116b914b90e3e0838c0ad0bd83b7f75d");
  assert.equal(git("status", "--porcelain=v1", "--untracked-files=all"), "");
  for (const [path, raw] of Object.entries(row(row(binding["candidate"])["files"]))) {
    assert(
      !path.startsWith("/") && path.split("/").every((part) => part.length > 0 && part !== ".."),
    );
    const metadata = await lstat(root + "/" + path);
    assert(metadata.isFile() && metadata.nlink === 1);
    const bytes = await readFile(root + "/" + path),
      expected = row(raw);
    assert.equal(bytes.length, expected["bytes"], path);
    assert.equal(digest(bytes), expected["sha256"], path);
    assert.equal(blob(bytes), expected["blob"], path);
  }
}

type ReadApi = (repository: string, path: string) => Promise<unknown>;
async function gitEntry(
  read: ReadApi,
  revision: string,
  path: string,
  expectedBlob: string,
): Promise<Row> {
  const commit = row(await read(central, "git/commits/" + revision));
  assert.equal(commit["sha"], revision);
  const treeSha = sha(row(commit["tree"])["sha"]);
  const tree = row(await read(central, "git/trees/" + treeSha + "?recursive=1"));
  assert.equal(tree["sha"], treeSha);
  assert.equal(tree["truncated"], false);
  const found = rows(tree["tree"]).filter((item) => item["path"] === path);
  assert.equal(found.length, 1);
  const entry = row(found[0]);
  assert.equal(entry["mode"], "100644");
  assert.equal(entry["type"], "blob");
  assert.equal(entry["sha"], expectedBlob);
  positive(entry["size"]);
  return entry;
}
async function gitJson(
  read: ReadApi,
  revision: string,
  path: string,
  expectedBlob: string,
): Promise<unknown> {
  const entry = await gitEntry(read, revision, path, expectedBlob);
  const result = row(await read(central, "git/blobs/" + expectedBlob));
  assert.equal(result["encoding"], "base64");
  const bytes = Buffer.from(text(result["content"]), "base64");
  assert(bytes.length <= 8 * 1024 * 1024);
  assert.equal(blob(bytes), expectedBlob);
  assert.equal(result["sha"], expectedBlob);
  assert.equal(result["size"], bytes.length);
  assert.equal(entry["size"], bytes.length);
  const value: unknown = JSON.parse(bytes.toString("utf8"));
  return value;
}

async function run(): Promise<void> {
  assert(process.argv.length === 3 && ["inspect", "producer"].includes(process.argv[2] ?? ""));
  const raw: unknown = JSON.parse(await readFile(new URL("binding.json", directory), "utf8"));
  const binding = assertBinding(raw);
  await inputs(binding);
  if (process.argv[2] === "inspect") {
    console.log(
      JSON.stringify({
        state: "preparation-inputs-verified",
        executionAuthorized: false,
        source: binding["consumer"],
        candidate: binding["candidate"],
        target: binding["target"],
      }),
    );
    return;
  }
  const authority = acceptedAuthority(binding);
  assert.equal(process.env["GITHUB_ACTIONS"], "true");
  assert.equal(process.env["GITHUB_REPOSITORY"], repository);
  assert.equal(process.env["GITHUB_REPOSITORY_ID"], "1310245598");
  assert.notEqual(process.getuid?.(), 0);
  await physicalCandidate(binding);
  const token = text(process.env["CENTRAL_READ_TOKEN"]);
  const read: ReadApi = async (repo, path) => {
    assert(repo === central || repo === repository);
    assert(!path.includes("..") && !/[\\#\r\n]/u.test(path));
    const response = await fetch(`https://api.github.com/repos/${repo}/${path}`, {
      headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + token },
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
    });
    assert(response.ok, `Read-only provider preflight failed: HTTP ${response.status}`);
    const bytes = await response.text();
    assert(Buffer.byteLength(bytes) <= 16 * 1024 * 1024);
    const result: unknown = JSON.parse(bytes);
    return result;
  };
  const expected: unknown = JSON.parse(
    await readFile(new URL("inputs/qualified-target.json", directory), "utf8"),
  );
  const observe = async (): Promise<Row> => {
    // Cache only immutable Git object reads within one observation. The second
    // observation receives a new cache and rereads all provider objects.
    const immutable = new Map<string, Promise<unknown>>();
    const git: ReadApi = (repo, path) => {
      assert(path.startsWith("git/"));
      const key = repo + "/" + path;
      let result = immutable.get(key);
      if (!result) {
        result = read(repo, path);
        immutable.set(key, result);
      }
      return result;
    };
    const revision = sha(authority["revision"]),
      selected = sha(authority["selectionMergeRevision"]);
    const [
      centralBranch,
      consumerBranch,
      pull,
      selection,
      revocation,
      policy,
      registry,
      selectionPolicy,
      selectionRegistry,
      selectionAuthority,
      revokedAuthority,
      comparison,
    ] = await Promise.all([
      read(central, "branches/main"),
      read(repository, "branches/main"),
      read(repository, "pulls/111"),
      read(central, "pulls/" + positive(authority["selectionPullNumber"])),
      read(central, "pulls/" + positive(authority["revocationPullNumber"])),
      gitJson(git, revision, policyPath, sha(authority["policyBlob"])),
      gitJson(git, revision, registryPath, sha(authority["registryBlob"])),
      gitJson(git, selected, policyPath, sha(authority["policyBlob"])),
      gitJson(git, selected, registryPath, sha(authority["registryBlob"])),
      gitJson(git, selected, authorityPath, sha(authority["selectionAuthorityBlob"])),
      gitJson(git, revision, authorityPath, sha(authority["revokedAuthorityBlob"])),
      read(central, "compare/" + selected + "..." + revision),
    ]);
    const grant = row(row(selectionAuthority)["orch"]),
      retainedSources: Row = {};
    for (const [key, path] of [
      ["proof", proofPath],
      ["verifier_source", verifierPath],
    ] as const) {
      const coordinate = row(grant[key]);
      assert.equal(coordinate["path"], path);
      const recordedRevision = sha(coordinate["revision"]),
        expectedBlob = sha(coordinate["blob"]);
      const [recorded, before, current] = await Promise.all([
        gitEntry(git, recordedRevision, path, expectedBlob),
        gitEntry(git, selected, path, expectedBlob),
        gitEntry(git, revision, path, expectedBlob),
      ]);
      retainedSources[key] = { recordedRevision, recorded, selection: before, current };
    }
    const result = {
      centralBranch,
      consumerBranch,
      candidate: pull,
      selection,
      revocation,
      policy,
      registry,
      selectionPolicy,
      selectionRegistry,
      selectionAuthority,
      revokedAuthority,
      retainedSources,
      selectionToRevocation: { baseRevision: selected, headRevision: revision, comparison },
    };
    assertLive(binding, row(expected), result);
    return result;
  };
  const first = await observe();
  assert.deepEqual(await observe(), first, "Producer input state changed during final reread");
  console.log(
    JSON.stringify({
      state: "producer-preflight-passed",
      qualificationAccepted: false,
      authorityRevision: authority["revision"],
      observations: first,
    }),
  );
}
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void run();
}
