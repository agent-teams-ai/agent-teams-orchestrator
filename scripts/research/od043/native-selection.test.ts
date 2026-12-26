import assert from "node:assert/strict";
import test from "node:test";
import { od043Inputs } from "./native-selection.ts";

await test("OD-043 native inputs include its store, shared tooling and borrowed PostgreSQL fixture", () => {
  for (const path of [
    "scripts/research/od043/store/postgres.ts", "scripts/research/od043/required-tests.json",
    "scripts/research/od043/native-selection.ts", "scripts/research/od043/run-native.ts",
    "scripts/ci/native-selection.ts", "scripts/ci/run-required-native-tests.ts", "architecture/foundation/source-dependencies.yaml",
    "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".npmrc", ".node-version",
    "tsconfig.json", "toolchain.config.json", ".oxlintrc.common.json", ".oxlintrc.research.json",
    ".github/workflows/architecture.yml", "packages/contexts/agent-context/package.json",
    "packages/contexts/agent-context/tests/features/sandbox-manifest/pg-fixture.ts",
  ]) {
    assert.equal(od043Inputs.affected(path), true, path);
    assert.equal(od043Inputs.independent(path), false, path);
  }
  assert.deepEqual(od043Inputs.selectionSources, [
    "scripts/research/od043/native-selection.ts", "scripts/research/od043/run-native.ts",
  ]);
});

await test("OD-043 native omission is limited to independently owned inputs", () => {
  for (const path of ["docs/architecture/repository-tooling.md", "README.md", "AGENTS.md", "CLAUDE.md",
    "packages/platform/local-host-control/src/index.ts", "packages/platform/local-host-control/tests/example.test.ts"]) {
    assert.equal(od043Inputs.independent(path), true, path);
    assert.equal(od043Inputs.affected(path), false, path);
  }
  for (const path of ["unmapped/new-input.ts", "docs/generated.ts", "packages/contexts/agent-context/src/index.ts"]) {
    assert.equal(od043Inputs.independent(path), false, path);
  }
});
