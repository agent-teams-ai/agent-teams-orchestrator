import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, posix } from "node:path";
import {
  checkFeatureModuleOnDisk,
  type NodeCheckConfig,
  type NodeReport,
} from "@agent-teams/feature-module-standard/node";

const parent = "src/features/manifest";
const child = `${parent}/features/summary`;
const grandchild = `${child}/features/format`;
const sibling = `${parent}/features/audit`;
const external = "src/features/exporter";

export const fixturePaths = Object.freeze({
  parentApi: `${parent}/application/api.ts`,
  parentComposition: `${parent}/composition/index.ts`,
  childApi: `${child}/application/api.ts`,
  childPrivate: `${child}/application/private.ts`,
  grandchildApi: `${grandchild}/application/api.ts`,
  siblingApi: `${sibling}/application/api.ts`,
  externalApi: `${external}/application/api.ts`,
});

function publicProbe(file: string, target: string, symbol: string, expected: unknown): string {
  const specifier = posix.relative(posix.dirname(file), target);
  return [
    'import assert from "node:assert/strict";',
    'import test from "node:test";',
    `import { ${symbol} } from ${JSON.stringify(specifier)};`,
    `test("${symbol} returns the owned public result", () => {`,
    `  assert.equal(${symbol}(" alpha "), ${JSON.stringify(expected)});`,
    "});",
    "",
  ].join("\n");
}

const probes = [
  [
    "tests/features/manifest/public.test.ts",
    fixturePaths.parentApi,
    "summary",
    "summary(format:ALPHA)",
  ],
  [
    "tests/features/manifest/features/summary/public.test.ts",
    fixturePaths.childApi,
    "summary",
    "summary(format:ALPHA)",
  ],
  [
    "tests/features/manifest/features/summary/features/format/public.test.ts",
    fixturePaths.grandchildApi,
    "formatText",
    "format:ALPHA",
  ],
  ["tests/features/manifest/features/audit/public.test.ts", fixturePaths.siblingApi, "audit", 7],
  [
    "tests/features/exporter/public.test.ts",
    fixturePaths.externalApi,
    "describe",
    "summary(format:ALPHA)|audit:7",
  ],
] as const;

export const fixtureFiles: Readonly<Record<string, string>> = Object.freeze({
  "package.json": '{"name":"@test/orchestrator-nested-source","private":true,"type":"module"}\n',
  "test-contract.json": `${JSON.stringify({
    schemaVersion: 1,
    required: probes.map(([file, , symbol]) => ({
      file,
      names: [`${symbol} returns the owned public result`],
      kind: "test",
    })),
    exceptions: [],
  })}\n`,
  "src/composition.ts": [
    'import { createManifest } from "./features/manifest/composition/index.ts";',
    "export const create = createManifest;",
    "",
  ].join("\n"),
  [fixturePaths.parentApi]: [
    'export { summary } from "../features/summary/application/api.ts";',
    'export { audit } from "../features/audit/application/api.ts";',
    "",
  ].join("\n"),
  [`${parent}/composition/contract.ts`]:
    "export interface ManifestOptions { readonly label: string }\n",
  [fixturePaths.parentComposition]: [
    'import { createSummary } from "../features/summary/composition/index.ts";',
    'import { createAudit } from "../features/audit/composition/index.ts";',
    'import type { ManifestOptions } from "./contract.ts";',
    "export function createManifest(options: ManifestOptions) {",
    "  return { label: options.label, summary: createSummary(), audit: createAudit() };",
    "}",
    "",
  ].join("\n"),
  [fixturePaths.childApi]: [
    'import { formatText } from "../features/format/application/api.ts";',
    'import { prefix } from "./private.ts";',
    'export { formatText } from "../features/format/application/api.ts";',
    "export interface SummaryValue { readonly text: string }",
    "export function summary(value: string): string { return `${prefix}(${formatText(value)})`; }",
    "",
  ].join("\n"),
  [fixturePaths.childPrivate]: 'export const prefix = "summary";\n',
  [`${child}/composition/index.ts`]: [
    'import { createFormatter } from "../features/format/composition/index.ts";',
    'import { summary } from "../application/api.ts";',
    "export function createSummary() { return { summary, format: createFormatter() }; }",
    "",
  ].join("\n"),
  [fixturePaths.grandchildApi]: [
    'import { normalize } from "./private.ts";',
    "export function formatText(value: string): string { return `format:${normalize(value)}`; }",
    "",
  ].join("\n"),
  [`${grandchild}/application/private.ts`]:
    "export function normalize(value: string): string { return value.trim().toUpperCase(); }\n",
  [`${grandchild}/composition/index.ts`]: [
    'import { formatText } from "../application/api.ts";',
    "export function createFormatter() { return formatText; }",
    "",
  ].join("\n"),
  [fixturePaths.siblingApi]: [
    "export interface AuditValue { readonly length: number }",
    "export function audit(value: string): number { return value.length; }",
    "",
  ].join("\n"),
  [`${sibling}/composition/index.ts`]: [
    'import { audit } from "../application/api.ts";',
    "export function createAudit() { return audit; }",
    "",
  ].join("\n"),
  [fixturePaths.externalApi]: [
    'import { summary, audit } from "../../manifest/application/api.ts";',
    "export function describe(value: string): string { return `${summary(value)}|audit:${audit(value)}`; }",
    "",
  ].join("\n"),
  ...Object.fromEntries(
    probes.map(([file, target, symbol, expected]) => [
      file,
      publicProbe(file, target, symbol, expected),
    ]),
  ),
});

const fixtureConfig: Omit<NodeCheckConfig, "consumerRoot"> = {
  sourceRoots: ["src"],
  testRoots: ["tests/features"],
  testFeaturesRoot: "tests/features",
  structure: {
    featuresRoot: "src/features",
    roleDirectories: { application: "application", composition: "composition" },
    subFeatureRoots: [child, grandchild, sibling],
  },
  surfaces: {
    public: [
      fixturePaths.parentApi,
      fixturePaths.childApi,
      fixturePaths.grandchildApi,
      fixturePaths.siblingApi,
      fixturePaths.externalApi,
    ],
    compositionContract: [`${parent}/composition/contract.ts`],
    compositionSurface: [parent, child, grandchild, sibling].map(
      (root) => `${root}/composition/index.ts`,
    ),
  },
  moduleComposition: ["src/composition.ts"],
  republications: [
    { from: "manifest", to: "manifest/summary", surface: "public" },
    { from: "manifest", to: "manifest/audit", surface: "public" },
    { from: "manifest/summary", to: "manifest/summary/format", surface: "public" },
  ],
  useEdges: [
    { from: "exporter", to: "manifest" },
    { from: "manifest/summary", to: "manifest/summary/format" },
  ],
};

export const inspectFixture = (root: string): Promise<NodeReport> =>
  checkFeatureModuleOnDisk({ ...fixtureConfig, consumerRoot: root });

export async function writeFixtureFiles(
  root: string,
  files: Readonly<Record<string, string>>,
): Promise<void> {
  for (const [file, content] of Object.entries(files)) {
    assert.ok(
      Object.hasOwn(fixtureFiles, file),
      `Only an existing fixture file may change: ${file}`,
    );
    await mkdir(dirname(join(root, file)), { recursive: true });
    await writeFile(join(root, file), content);
  }
}

export async function assertFixtureRestored(root: string): Promise<void> {
  for (const [file, content] of Object.entries(fixtureFiles)) {
    assert.deepEqual(await readFile(join(root, file)), Buffer.from(content), file);
  }
}

export async function withNestedFixture(action: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), "orchestrator-f2-nesting-"));
  try {
    await writeFixtureFiles(root, fixtureFiles);
    await action(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
