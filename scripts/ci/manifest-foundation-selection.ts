import type { NativeInputs } from "./native-selection.ts";

const sharedInputs = new Set([
  "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".npmrc", ".node-version",
  "tsconfig.json", "toolchain.config.json", ".oxlintrc.common.json", ".oxlintrc.json",
  ".github/workflows/architecture.yml",
]);

export const manifestFoundationInputs: NativeInputs = {
  selectionSources: ["scripts/ci/manifest-foundation-selection.ts", "scripts/ci/run-manifest-foundation.ts"],
  affected: (path) => sharedInputs.has(path)
    || path.startsWith("packages/contexts/agent-context/")
    || path.startsWith("scripts/ci/")
    || path.startsWith("architecture/foundation/"),
  independent: (path) => (path.startsWith("docs/") && path.endsWith(".md"))
    || ["README.md", "AGENTS.md", "CLAUDE.md"].includes(path)
    || path.startsWith("packages/platform/local-host-control/src/")
    || path.startsWith("packages/platform/local-host-control/tests/"),
};
