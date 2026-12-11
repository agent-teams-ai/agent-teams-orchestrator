import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";

import { observeSourceGraph, type SourceGraph } from "@agent-teams/engineering-foundation/source-graph";
import { checkFeatureModuleOnDisk, type DiagnosticCode, type NodeCheckConfig, type NodeReport } from "@agent-teams/feature-module-standard/node";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function record(value: unknown): Record<string, unknown> {
  assert.ok(isRecord(value));
  return value;
}

const [subjectArgument, sizeArgument, inputArgument, outputArgument, runMode] = process.argv.slice(2);
assert.equal(process.argv.length, 7);
assert.ok(subjectArgument !== undefined && isAbsolute(subjectArgument));
assert.ok(inputArgument !== undefined && isAbsolute(inputArgument));
assert.ok(outputArgument !== undefined && isAbsolute(outputArgument));
const subject = subjectArgument;
const outputPath = outputArgument;
const requestedSize = Number(sizeArgument);
assert.ok([8, 100, 500, 1000].includes(requestedSize));
assert.ok(runMode === "baseline" || runMode === "controls" && requestedSize === 8);
const expectations = record(JSON.parse(await readFile(inputArgument, "utf8")));
assert.equal(expectations["size"], requestedSize);

const parent = "src/features/manifest";
const summary = `${parent}/features/summary`;
const audit = `${parent}/features/audit`;
const featureId = (index: number): string => `manifest/summary/f${String(index).padStart(3, "0")}`;
const leafRoot = (index: number): string => `${summary}/features/f${String(index).padStart(3, "0")}`;
const leafContract = (index: number): string => `${leafRoot(index)}/composition/f${String(index).padStart(3, "0")}.contracts.ts`;

/** Expectations declare the owner profile; all imports and files come from the public disk runner. */
function profile(root: string, size: number): NodeCheckConfig {
  const leaves = Array.from({ length: size }, (_, index) => index);
  const useEdges = [
    { from: "manifest", to: "manifest/summary" }, { from: "manifest", to: "manifest/audit" },
    ...leaves.map((index) => ({ from: "manifest/summary", to: featureId(index) })),
    ...leaves.flatMap((index) => {
      if (index === 0) {return [];}
      const targets = index < 3 ? [index - 1] : [Math.floor(index / 2), index - 1];
      return targets.map((to) => ({ from: featureId(index), to: featureId(to) }));
    }),
  ];
  return {
    consumerRoot: root, sourceRoots: ["src"], testRoots: ["tests/features/manifest"],
    testFeaturesRoot: "tests/features",
    structure: { featuresRoot: "src/features", subFeatureRoots: [summary, audit, ...leaves.map(leafRoot)],
      roleDirectories: { contracts: "contracts", application: "application", composition: "composition" } },
    surfaces: {
      public: [`${parent}/contracts/value.ts`, `${parent}/application/api.ts`, `${summary}/contracts/value.ts`,
        `${audit}/contracts/audit.ts`, `${audit}/application/audit.ts`, ...leaves.map((index) => `${leafRoot(index)}/contracts/value.ts`)],
      compositionContract: [`${parent}/composition/manifest.contracts.ts`, `${summary}/composition/summary.contracts.ts`,
        `${audit}/composition/audit.contracts.ts`, ...leaves.map(leafContract)],
      compositionSurface: [`${parent}/composition/manifest.group.ts`, `${summary}/composition/summary.group.ts`,
        ...leaves.map((index) => `${leafRoot(index)}/composition/f${String(index).padStart(3, "0")}.group.ts`)],
    },
    moduleComposition: ["src/composition/growth.root.ts"], useEdges,
    republications: [
      { from: "manifest", to: "manifest/summary", surface: "public" },
      { from: "manifest", to: "manifest/audit", surface: "public" },
      { from: "manifest/summary", to: featureId(size - 1), surface: "public" },
    ],
  };
}

function assertComplete(report: NodeReport | SourceGraph): void {
  assert.deepEqual(report.parseFailures, []);
  assert.deepEqual(report.unresolved, []);
  assert.deepEqual(report.unresolvedRuntimeReferences, []);
}

function assertPositive(report: NodeReport, size: number): void {
  assertComplete(report);
  assert.equal(report.ok, true, JSON.stringify(report.diagnostics));
  assert.deepEqual(report.diagnostics, []);
  assert.deepEqual(report.budgetWarnings, []);
  const observed = report.features.map((feature) => {
    const metric = report.metrics.find((row) => row.id === feature.id); assert.ok(metric);
    return { id: feature.id, parent: feature.parent ?? null, depth: feature.depth,
      sourceFiles: metric.sourceFiles, subFeatures: metric.subFeatures };
  }).toSorted((left, right) => left.id.localeCompare(right.id, "en"));
  assert.deepEqual(observed, expectations["features"]);
  const testCounts = Object.fromEntries(report.metrics.map((row) => [row.id, row.testFiles]));
  assert.equal(testCounts["manifest"], 5);
  assert.equal(testCounts["manifest/summary"], 1);
  assert.equal(testCounts["manifest/audit"], 0);
  for (let index = 0; index < size; index += 1) {assert.equal(testCounts[featureId(index)], 1);}
}

function observedPredecessors(graph: SourceGraph, size: number) {
  const expected: string[] = [];
  for (let index = 1; index < size; index += 1) {
    for (let earlier = 0; earlier < index; earlier += 1) {
      if (earlier === index - 1 || earlier === Math.floor(index / 2)) {expected.push(`${index}->${earlier}`);}
    }
  }
  const found = (mode: "type-only" | "runtime") => graph.edges.flatMap((edge) => {
    const from = /\/features\/f(\d+)\/composition\/(f\d+\.contracts|value\.declaration)\.ts$/u.exec(edge.from);
    const to = /\/features\/f(\d+)\/composition\/f\d+\.contracts\.ts$/u.exec(edge.to);
    if (!from || !to || from[1] === to[1]) {return [];}
    const selected = mode === "runtime" ? from[2] === "value.declaration" : from[2]?.endsWith(".contracts");
    if (!selected) {return [];}
    assert.equal(edge.mode, mode);
    return [`${Number(from[1])}->${Number(to[1])}`];
  }).toSorted();
  const typeMaps = found("type-only");
  const declarations = found("runtime");
  assert.deepEqual(typeMaps, expected.toSorted());
  assert.deepEqual(declarations, expected.toSorted());
  return { typeMaps, declarations };
}

async function qualifySource(root: string, size: number) {
  const configuration = profile(root, size);
  const started = performance.now();
  const report = await checkFeatureModuleOnDisk(configuration);
  assertPositive(report, size);
  const fmsWallMs = performance.now() - started;
  // This checkpoint is deliberately not a successful source-stage receipt.
  // If the external source deadline kills this child during graph observation,
  // retained evidence still distinguishes completed FMS validation from an
  // unfinished source graph. No timeout or acceptance criterion changes.
  await writeFile(`${outputPath}.fms-checkpoint.json`, `${JSON.stringify({
    schemaVersion: 1, status: "fms-only-passed", size, fmsWallMs,
  })}\n`, { flag: "wx" });
  const graphStarted = performance.now();
  const graph = await observeSourceGraph({ consumerRoot: root, roots: ["src"] });
  assertComplete(graph);
  const graphWallMs = performance.now() - graphStarted;
  const expected = record(expectations["inventory"]);
  assert.deepEqual(graph.files, expectations["paths"]);
  assert.equal(graph.files.length, expected["sourceFiles"]);
  assert.equal(graph.edges.length, expected["sourceEdges"]);
  assert.equal(graph.edges.filter((edge) => edge.mode === "runtime").length, expected["sourceRuntimeEdges"]);
  assert.equal(graph.external.length, expected["externalImports"]);
  assert.ok(graph.external.every((edge) => ["@get-modular/core", "@get-modular/assembly"].includes(edge.specifier)));
  const topology = observedPredecessors(graph, size);
  return { status: "passed", size, wallMs: performance.now() - started,
    stageTimings: { fmsWallMs, graphWallMs }, configuration, report, graph, topology,
    limit: "Observed nested source with the installed FMS Node runner; bare packages remain external facts until native installed compiler/runtime qualification." };
}

interface Control {
  readonly name: string;
  readonly path: string;
  readonly prefix: string;
  readonly code: DiagnosticCode;
  readonly mentions?: readonly string[];
  readonly absent?: DiagnosticCode;
}

const controls: readonly Control[] = [
  { name: "private sibling implementation", path: `${leafRoot(1)}/composition/value.module.ts`,
    prefix: 'import "../../f000/application/use-cases/read-value.js";', code: "deep-import" },
  { name: "sibling bypasses private grandchild", path: `${audit}/application/audit.ts`,
    prefix: 'import type { Value } from "../../summary/features/f000/contracts/value.js";', code: "not-visible" },
  { name: "grandparent assembles grandchild", path: `${parent}/composition/manifest.group.ts`,
    prefix: 'import { featureGroup as child } from "../features/summary/features/f000/composition/f000.group.js";', code: "assembly-misplaced" },
  { name: "republication skips summary", path: `${parent}/contracts/value.ts`,
    prefix: 'export type { Value as Bypass } from "../features/summary/features/f000/contracts/value.js";', code: "republication-skips-level" },
  { name: "application consumes composition contract", path: `${audit}/application/audit.ts`,
    prefix: 'import type { AuditCapabilities } from "../composition/audit.contracts.js";', code: "composition-contract-layer" },
  { name: "type back-edge is a feature cycle only", path: leafContract(0),
    prefix: 'import type { FeatureContracts as BackEdge } from "../../f001/composition/f001.contracts.js";',
    code: "feature-cycle", mentions: [featureId(0), featureId(1)], absent: "load-cycle" },
  { name: "actual runtime cycle", path: leafContract(0),
    prefix: 'import { declaration as BackEdge } from "../../f001/composition/value.declaration.js";',
    code: "load-cycle", mentions: [leafContract(0), `${leafRoot(1)}/composition/value.declaration.ts`] },
];

/** Source-only rejecting controls are never evaluated as application modules. */
async function qualifySourceControls(root: string) {
  const baseline = await qualifySource(root, 8);
  const rows = [];
  for (const control of controls) {
    const path = join(root, control.path);
    const original = await readFile(path);
    try {
      await writeFile(path, Buffer.concat([Buffer.from(`${control.prefix}\n`), original]));
      const report = await checkFeatureModuleOnDisk(profile(root, 8));
      assertComplete(report);
      assert.equal(report.ok, false);
      assert.ok(report.diagnostics.some((item) => item.code === control.code && item.severity === "error"
        && (control.mentions === undefined ? item.path === control.path && item.line === 1
          : control.mentions.every((part) => item.message.includes(part)))), JSON.stringify(report.diagnostics));
      if (control.absent !== undefined) {assert.equal(report.diagnostics.some((item) => item.code === control.absent), false);}
      rows.push({ name: control.name, expectedCode: control.code, changedPath: control.path, report });
    } finally { await writeFile(path, original); }
    assert.deepEqual(await readFile(path), original);
    assertPositive(await checkFeatureModuleOnDisk(profile(root, 8)), 8);
  }
  return { ...baseline, controls: rows, restored: true };
}

const result = runMode === "controls" ? await qualifySourceControls(subject) : await qualifySource(subject, requestedSize);
await writeFile(outputPath, `${JSON.stringify(result, null, 2)}\n`, { flag: "wx" });
