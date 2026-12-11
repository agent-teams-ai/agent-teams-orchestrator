import type { NativeInputs } from "../../ci/native-selection.ts";

const sharedInputs = new Set([
  "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".npmrc", ".node-version",
  "tsconfig.json", "toolchain.config.json", ".oxlintrc.common.json", ".oxlintrc.research.json",
  ".github/workflows/architecture.yml",
  "packages/contexts/agent-context/package.json",
  "packages/contexts/agent-context/tests/features/sandbox-manifest/pg-fixture.ts",
]);

export const od043Inputs: NativeInputs = {
  selectionSources: [
    "scripts/research/od043/native-selection.ts",
    "scripts/research/od043/run-native.ts",
  ],
  affected: (path) => sharedInputs.has(path)
    || path.startsWith("scripts/research/od043/")
    || path.startsWith("scripts/ci/")
    || path.startsWith("architecture/foundation/"),
  // Only these inputs are independent of this private store experiment.
  independent: (path) => (path.startsWith("docs/") && path.endsWith(".md"))
    || ["README.md", "AGENTS.md", "CLAUDE.md"].includes(path)
    || path.startsWith("packages/platform/local-host-control/src/")
    || path.startsWith("packages/platform/local-host-control/tests/"),
};
