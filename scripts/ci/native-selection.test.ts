import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { selectNative, type NativeInputs } from "./native-selection.ts";
import { assertRequiredNativeCompletion } from "./run-required-native-tests.ts";

const inputs: NativeInputs = {
  selectionSources: ["owner/map.ts", "owner/run.ts"],
  affected: (path) => path.startsWith("owner/") || path === "pnpm-lock.yaml",
  independent: (path) => path.startsWith("docs/"),
};

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "TEST-native-selection-"));
  const git = (...args: string[]) => execFileSync("git", args, {
    cwd: root, encoding: "utf8", timeout: 10_000, stdio: ["ignore", "pipe", "pipe"],
  }).trim();
  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  };
  const commit = () => {
    git("add", "--all");
    git("commit", "--quiet", "--allow-empty", "-m", "test: native selection fixture");
    return git("rev-parse", "HEAD");
  };
  try {
    git("init", "--quiet");
    git("config", "user.name", "TEST fixture");
    git("config", "user.email", "fixture@example.invalid");
    git("config", "commit.gpgsign", "false");
    write("scripts/ci/native-selection.ts", readFileSync(fileURLToPath(new URL("native-selection.ts", import.meta.url)), "utf8"));
    // Inert Git input bytes, never compiled or executed as a consumer program.
    write("owner/map.ts", "TEST map bytes\n");
    write("owner/run.ts", "TEST runner bytes\n");
    write("owner/input.ts", "TEST native input bytes\n");
    write("docs/fixture.md", "# Native selection fixture\n");
    const base = commit();
    return { root, git, write, commit, base, close: () => { rmSync(root, { recursive: true, force: true }); } };
  } catch (error) {
    rmSync(root, { recursive: true, force: true });
    throw error;
  }
}

await test("native selection binds an unrelated complete change to its exact checkout", () => {
  const f = fixture();
  try {
    f.write("docs/fixture.md", "# Updated documentation\n");
    const head = f.commit();
    const result = selectNative(f.root, f.base, head, inputs);
    assert.equal(result.selected, false);
    assert.equal(result.reason, "complete-change-has-no-native-input");
    assert.deepEqual(result.paths, ["docs/fixture.md"]);
    assert.equal(result.checkout, head);
    assert.equal(result.mergeBase, f.base);
    f.write("owner/input.ts", "TEST uncommitted native input\n");
    assert.equal(selectNative(f.root, f.base, head, inputs).reason, "checkout-has-uncommitted-inputs");
    f.git("checkout", "--", "owner/input.ts");
    f.write("untracked-input.ts", "TEST untracked input\n");
    assert.equal(selectNative(f.root, f.base, head, inputs).selected, true);
    rmSync(join(f.root, "untracked-input.ts"));
    const later = f.commit();
    assert.notEqual(later, head);
    assert.equal(selectNative(f.root, f.base, head, inputs).selected, true);
  } finally { f.close(); }
});

await test("native selection includes deletions and both sides of a renamed input", () => {
  const f = fixture();
  try {
    f.git("mv", "owner/input.ts", "docs/renamed.md");
    const renamed = selectNative(f.root, f.base, f.commit(), inputs);
    assert.equal(renamed.selected, true);
    assert.deepEqual(renamed.paths, ["docs/renamed.md", "owner/input.ts"]);
    f.git("checkout", "--detach", f.base);
    f.git("rm", "owner/input.ts");
    const deleted = selectNative(f.root, f.base, f.commit(), inputs);
    assert.equal(deleted.selected, true);
    assert.deepEqual(deleted.paths, ["owner/input.ts"]);
  } finally { f.close(); }
});

await test("native selection includes shared inputs from the actual merge checkout", () => {
  const f = fixture();
  try {
    f.write("docs/fixture.md", "# Candidate documentation\n");
    const candidate = f.commit();
    f.git("branch", "TEST-candidate", candidate);
    f.git("checkout", "--detach", f.base);
    f.write("pnpm-lock.yaml", "TEST newer base dependency closure\n");
    const base = f.commit();
    f.git("merge", "--no-ff", "--no-edit", "TEST-candidate");
    const actual = f.git("rev-parse", "HEAD");
    const result = selectNative(f.root, base, candidate, inputs);
    assert.equal(result.selected, true);
    assert.equal(result.reason, "native-or-shared-input-changed");
    assert.equal(result.checkout, actual);
    assert.equal(result.mergeBase, f.base);
    assert.deepEqual(result.paths, ["docs/fixture.md", "pnpm-lock.yaml"]);
  } finally { f.close(); }
});

await test("native selection requires shared, unknown, helper, map and runner changes", () => {
  const f = fixture();
  try {
    for (const path of ["pnpm-lock.yaml", "unmapped/input.ts", "scripts/ci/native-selection.ts", "owner/map.ts", "owner/run.ts"]) {
      f.git("checkout", "--detach", f.base);
      f.write(path, "TEST changed input\n");
      const result = selectNative(f.root, f.base, f.commit(), inputs);
      assert.equal(result.selected, true, path);
      assert.equal(result.reason, path === "pnpm-lock.yaml" ? "native-or-shared-input-changed"
        : path === "unmapped/input.ts" ? "unmapped-input-changed" : "selector-changed-from-trusted-base");
    }
  } finally { f.close(); }
});

await test("native selection never omits for missing history, missing rules or overlapping affected inputs", () => {
  const f = fixture();
  try {
    assert.equal(selectNative(f.root, "", f.base, inputs).selected, true);
    assert.equal(selectNative(f.root, "f".repeat(40), f.base, inputs).selected, true);
    f.write("docs/fixture.md", "# A shared fixture\n");
    const overlapping = { ...inputs, affected: (path: string) => path.startsWith("docs/") };
    assert.equal(selectNative(f.root, f.base, f.commit(), overlapping).selected, true);
    f.git("rm", "scripts/ci/native-selection.ts");
    const withoutHelper = f.commit();
    f.write("scripts/ci/native-selection.ts", "TEST newly added helper\n");
    const result = selectNative(f.root, withoutHelper, f.commit(), inputs);
    assert.equal(result.selected, true);
    assert.equal(result.reason, "incomplete-history-or-selector");
  } finally { f.close(); }
});

await test("native execution refuses a completed result after caller cancellation", () => {
  const cancellation = new AbortController();
  const result = {
    exitCode: 0,
    signal: null,
    stdout: "Mandatory Node tests: 2 required identities completed or exactly excepted\n",
  };
  assert.doesNotThrow(() => assertRequiredNativeCompletion(result, cancellation.signal, 2));
  cancellation.abort();
  assert.throws(
    () => assertRequiredNativeCompletion(result, cancellation.signal, 2),
    (error: unknown) => error === cancellation.signal.reason,
  );
});
