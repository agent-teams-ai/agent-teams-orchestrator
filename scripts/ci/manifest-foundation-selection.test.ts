import assert from "node:assert/strict";
import test from "node:test";
import { manifestFoundationInputs } from "./manifest-foundation-selection.ts";

await test("Manifest native inputs include its implementation, installed cohort, tests and owning tooling", () => {
  for (const path of [
    "packages/contexts/agent-context/src/features/sandbox-manifest/composition/feature-module-factory.ts",
    "packages/contexts/agent-context/tests/features/sandbox-manifest/pg-fixture.ts",
    "packages/contexts/agent-context/tests/qualification/sandbox-manifest/consumer-lock.yaml",
    "packages/contexts/agent-context/tests/qualification/installed/installed-foundation.case.ts",
    "packages/contexts/agent-context/tests/qualification/installed/installed-manifest-consumer.ts",
    "packages/contexts/agent-context/tsconfig.test.json",
    "pnpm-lock.yaml", "pnpm-workspace.yaml", "package.json", ".node-version",
    "scripts/ci/run-manifest-foundation.ts", "scripts/ci/run-required-native-tests.ts", ".github/workflows/architecture.yml",
    "architecture/foundation/manifest-foundation-tests.json",
  ]) {
    assert.equal(manifestFoundationInputs.affected(path), true, path);
  }
  assert.deepEqual(manifestFoundationInputs.selectionSources, ["scripts/ci/manifest-foundation-selection.ts", "scripts/ci/run-manifest-foundation.ts"]);
});

await test("Manifest native omission is limited to independently owned inputs", () => {
  for (const path of ["docs/architecture/overview.md", "packages/platform/local-host-control/src/index.ts", "packages/platform/local-host-control/tests/discovery.test.ts"]) {
    assert.equal(manifestFoundationInputs.independent(path), true, path);
    assert.equal(manifestFoundationInputs.affected(path), false, path);
  }
  for (const path of ["packages/platform/local-host-control/package.json", "unknown/input.ts", "docs/native-fixture.json"]) {
    assert.equal(manifestFoundationInputs.independent(path), false, path);
  }
});
