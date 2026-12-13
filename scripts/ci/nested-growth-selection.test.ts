import assert from "node:assert/strict";
import test from "node:test";
import { nestedGrowthInputs, nestedGrowthSeriesInputs } from "./nested-growth-selection.ts";

await test("nested growth selection includes generated-source tooling and the actual installed cohort", () => {
  for (const path of [
    "packages/contexts/agent-context/tests/qualification/nested-growth/generate.ts",
    "packages/contexts/agent-context/tests/qualification/nested-growth/selected-artifact-members.json",
    "packages/contexts/agent-context/tests/qualification/installed/installed-manifest-consumer.ts",
    "packages/contexts/agent-context/tests/qualification/sandbox-manifest/consumer-lock.yaml",
    "packages/contexts/agent-context/tests/qualification/sandbox-manifest/consumer-package.json",
    "packages/contexts/agent-context/tests/qualification/sandbox-manifest/consumer-workspace.yaml",
    "packages/contexts/agent-context/tsconfig.test.json",
    "pnpm-lock.yaml", "pnpm-workspace.yaml", "package.json", ".node-version",
    "scripts/ci/run-nested-growth.ts", "scripts/ci/run-required-native-tests.ts", "scripts/ci/run-nested-growth-series.ts", "scripts/ci/manifest-foundation-selection.ts",
    "scripts/architecture/check-nested-growth-source.ts",
    ".github/workflows/architecture.yml", "architecture/foundation/nested-growth-tests.json",
  ]) {
    assert.equal(nestedGrowthInputs.affected(path), true, path);
    assert.equal(nestedGrowthSeriesInputs.affected(path), true, path);
  }
  assert.deepEqual(nestedGrowthInputs.selectionSources,
    ["scripts/ci/nested-growth-selection.ts", "scripts/ci/run-nested-growth.ts"]);
  assert.deepEqual(nestedGrowthSeriesInputs.selectionSources,
    ["scripts/ci/nested-growth-selection.ts", "scripts/ci/run-nested-growth-series.ts"]);
});

await test("nested growth omission retains complete independently owned change limits", () => {
  for (const path of ["docs/architecture/overview.md", "packages/platform/local-host-control/src/index.ts"]) {
    assert.equal(nestedGrowthInputs.independent(path), true, path);
    assert.equal(nestedGrowthInputs.affected(path), false, path);
    assert.equal(nestedGrowthSeriesInputs.independent(path), true, path);
    assert.equal(nestedGrowthSeriesInputs.affected(path), false, path);
  }
  for (const path of ["unknown/input.ts", "docs/fixture.json", "packages/platform/local-host-control/package.json"]) {
    assert.equal(nestedGrowthInputs.independent(path), false, path);
    assert.equal(nestedGrowthSeriesInputs.independent(path), false, path);
  }
});
