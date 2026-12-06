import type { NativeInputs } from "./native-selection.ts";

const sharedInputs = new Set([
  "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".npmrc", ".node-version",
  "tsconfig.json", "toolchain.config.json", ".oxlintrc.common.json", ".oxlintrc.json",
  ".github/workflows/architecture.yml",
  "scripts/architecture/check-nested-growth-source.ts",
]);

// Keep the actual predicates in the owner map checked against the trusted base.
// Importing another suite's mutable predicates would leave them outside that check.
export const nestedGrowthInputs: NativeInputs = {
  selectionSources: ["scripts/ci/nested-growth-selection.ts", "scripts/ci/run-nested-growth.ts"],
  affected: (path) => sharedInputs.has(path)
    || path.startsWith("packages/contexts/agent-context/")
    || path.startsWith("scripts/ci/")
    || path.startsWith("architecture/foundation/"),
  independent: (path) => (path.startsWith("docs/") && path.endsWith(".md"))
    || ["README.md", "AGENTS.md", "CLAUDE.md"].includes(path)
    || path.startsWith("packages/platform/local-host-control/src/")
    || path.startsWith("packages/platform/local-host-control/tests/"),
};

// Both entrypoints use this checked owner map; each also binds its own runner.
export const nestedGrowthSeriesInputs: NativeInputs = {
  ...nestedGrowthInputs,
  selectionSources: ["scripts/ci/nested-growth-selection.ts", "scripts/ci/run-nested-growth-series.ts"],
};
