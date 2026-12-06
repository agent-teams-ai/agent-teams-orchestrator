import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import type { AnyEntry, ModuleGroup, SuccessfulComposition } from "@get-modular/assembly";
import type { ModuleDeclaration } from "@get-modular/core";
import { checkWiring, type SmokeStep } from "@get-modular/conformance";
import { createScope } from "@get-modular/resources";
import { expectedInventory, expectedValues, providerOracleParts, smallSeed17, smallSeed23Root } from "./oracle.ts";

type Tree = readonly (AnyEntry | ModuleGroup)[];
type Resources = ReturnType<typeof createScope>["resources"];
type Counter = Readonly<{ calls: number; reads: number }>;
export interface RuntimeSubject {
  readonly size: number;
  readonly variant: string;
  readonly modules: Tree;
  readonly declarations: readonly ModuleDeclaration[];
  readonly composition: SuccessfulComposition;
  readonly prepareMs: number;
  readonly audit: (value: number) => string;
  readonly run: (seed: number, resources: Resources) => Promise<unknown>;
  readonly smoke: () => Promise<{
    readonly steps: readonly SmokeStep[];
    readonly counters: readonly Counter[];
    readonly inputReads: number;
    readonly modules: Tree;
  }>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function record(value: unknown): Record<string, unknown> {
  assert.ok(isRecord(value));
  return value;
}

function records(value: unknown): Record<string, unknown>[] {
  assert.ok(Array.isArray(value));
  return value.map((item: unknown) => record(item));
}

function numericValue(value: unknown): number {
  const result = record(value)["value"];
  assert.equal(typeof result, "number");
  assert.ok(typeof result === "number" && Number.isSafeInteger(result));
  return result;
}

function treeShape(items: Tree, path: readonly string[] = []): string[] {
  return items.flatMap((item) => "members" in item
    ? [`group:${[...path, item.name].join("/")}`, ...treeShape(item.members, [...path, item.name])]
    : [`entry:${path.join("/")}:${item.declaration.implementationId}`]);
}

function observedGraph(subject: RuntimeSubject) {
  const expected = expectedInventory(subject.size);
  const rows = subject.composition.plan.bindings;
  const dependencies = new Map<string, string[]>();
  for (const selection of subject.composition.plan.selections) {dependencies.set(selection.implementationId, []);}
  const edges: string[] = [];
  for (const row of rows) {
    const providers = dependencies.get(row.consumerImplementationId);
    assert.ok(providers);
    providers.push(...row.providerImplementationIds);
    for (const provider of row.providerImplementationIds) {
      assert.ok(dependencies.has(provider));
      edges.push(`${row.consumerImplementationId}|${provider}`);
    }
  }
  const depths = new Map<string, number>();
  while (depths.size < dependencies.size) {
    const before = depths.size;
    for (const [id, providers] of dependencies) {
      if (depths.has(id) || !providers.every((provider) => depths.has(provider))) {continue;}
      const priorDepths = providers.map((provider) => {
        const value = depths.get(provider); assert.ok(value !== undefined); return value;
      });
      depths.set(id, 1 + Math.max(0, ...priorDepths));
    }
    assert.ok(depths.size > before, "Observed dependency plan must remain acyclic");
  }
  const shape = treeShape(subject.modules);
  const groups = shape.filter((item) => item.startsWith("group:"));
  const entries = shape.filter((item) => item.startsWith("entry:"));
  assert.equal(groups.length, expected.groups);
  assert.equal(entries.length, expected.modules);
  assert.equal(Math.max(...groups.map((item) => item.slice(6).split("/").length)), expected.groupDepth);
  assert.equal(subject.declarations.length, expected.declarations);
  assert.equal(rows.length, expected.bindings);
  assert.equal(edges.length, expected.bindings);
  assert.equal(new Set(edges).size, expected.bindings);
  assert.equal(Math.max(...depths.values()), expected.pathNodes);
  assert.equal(depths.size, expected.declarations);
  const reached = new Set<string>();
  const selections = new Map(subject.composition.plan.selections.map((row) => [row.moduleId, row.implementationId]));
  const pending = subject.composition.plan.roots.map((id) => selections.get(id) ?? id);
  while (pending.length > 0) {
    const id = pending.pop(); assert.ok(id !== undefined);
    if (reached.has(id)) {continue;}
    reached.add(id);
    const providers = dependencies.get(id); assert.ok(providers);
    pending.push(...providers);
  }
  assert.equal(reached.size, expected.declarations);
  const third = subject.variant === "wrong-provider" ? "fixture/growth/f003/wrong" : "fixture/growth/f003/default";
  assert.deepEqual(rows.filter((row) => row.providerImplementationIds.includes(third))
    .map((row) => row.consumerImplementationId).toSorted(),
  ["fixture/growth/f004/default", "fixture/growth/f006/default", "fixture/growth/f007/default"]);
  return { shape, groups: groups.length, entries: entries.length, bindings: rows.length,
    providerOccurrences: edges.length, graphPathNodes: Math.max(...depths.values()),
    declarationCount: subject.declarations.length, reachableDeclarations: reached.size };
}

function checkSelectedRevision(subject: RuntimeSubject): void {
  const declaration = subject.declarations.find((item) => item.moduleId === "fixture/growth/f003");
  assert.ok(declaration);
  assert.deepEqual(declaration.provides.map((item) => item.compatibility.token),
    [`fixture/growth/f003/value/r${subject.variant === "shared-contract" ? 2 : 1}`]);
}

async function observeSeeds(subject: RuntimeSubject) {
  const rows = [];
  for (const seed of subject.variant === "wrong-provider" ? [17] : [17, 23]) {
    const scope = createScope({ name: `nested-growth-${subject.variant}-${seed}` });
    try {
      const started = performance.now();
      const outcome = record(await subject.run(seed, scope.resources));
      const runMs = performance.now() - started;
      assert.equal(outcome["status"], "succeeded");
      const created = records(outcome["created"]);
      const values = created.map((entry) => numericValue(entry["instance"]));
      const root = numericValue(record(outcome["roots"])["last"]);
      const expected = expectedValues(subject.size, seed);
      if (subject.variant === "wrong-provider") {
        assert.equal(subject.size, 8); assert.equal(root, 25484); assert.notEqual(root, smallSeed17.at(-1));
      } else {
        if (subject.variant === "leaf") {
          const last = expected.at(-1); assert.ok(last !== undefined);
          expected[expected.length - 1] = (last + 1) % 1000003;
        }
        assert.deepEqual(values, expected);
        assert.equal(root, expected.at(-1));
        if (subject.size === 8 && subject.variant === "baseline") {
          if (seed === 17) {assert.deepEqual(values, smallSeed17);}
          else {assert.equal(root, smallSeed23Root);}
        }
      }
      assert.equal(subject.audit(root), `audit:${root}`);
      const third = created.find((entry) => entry["moduleId"] === "fixture/growth/f003"
        || entry["implementationId"] === "fixture/growth/f003/default"
        || entry["implementationId"] === "fixture/growth/f003/wrong");
      assert.ok(third);
      const port = record(record(third["capabilities"])["fixture/growth/f003/value"]);
      assert.equal(Object.hasOwn(port, "readValue"), subject.variant === "shared-contract");
      rows.push({ seed, root, values, runMs });
    } finally {
      assert.deepEqual(await scope.control.close(), { complete: true, settled: true, debts: [] });
    }
  }
  return rows;
}

async function observeSmoke(subject: RuntimeSubject) {
  const expected = expectedInventory(subject.size);
  const started = performance.now();
  const observed = await subject.smoke();
  assert.deepEqual(treeShape(observed.modules), treeShape(subject.modules));
  assert.equal(observed.steps.length, expected.smokeAttempts);
  assert.equal(observed.counters.reduce((sum, row) => sum + row.calls, 0), expected.smokeFactoryCalls);
  assert.deepEqual(observed.counters.map((row) => row.calls), expected.callsByFeature);
  assert.equal(observed.inputReads, expected.inputReads);
  assert.equal(observed.inputReads + observed.counters.reduce((sum, row) => sum + row.reads, 0), expected.dependencyReads);
  assert.ok(observed.steps.every((step) => step.report.complete && step.report.settled && step.problem === undefined));
  const targets = Array.from({ length: subject.size }, (_, index) => `fixture/growth/f${String(index).padStart(3, "0")}/default`);
  assert.deepEqual(observed.steps.map((step) => [step.inject, step.at ?? null]), [
    ["none", null], ...targets.flatMap((target) => [["fail", target], ["abort", target]]),
  ]);
  return { wallMs: performance.now() - started, attempts: observed.steps.length,
    counters: observed.counters, inputReads: observed.inputReads,
    steps: observed.steps.map((step) => ({ inject: step.inject, at: step.at, outcome: step.outcome,
      closeComplete: step.report.complete, closeSettled: step.report.settled })) };
}

export async function qualifyRuntime(subject: RuntimeSubject): Promise<void> {
  assert.ok(["baseline", "leaf", "shared-contract", "wrong-provider"].includes(subject.variant));
  let rejection: unknown;
  try { checkWiring(subject.composition, providerOracleParts(subject.size), { declarations: subject.declarations }); }
  catch (error) { rejection = error; }
  if (subject.variant === "wrong-provider") {
    const error = record(rejection);
    assert.equal(error["code"], "conformance.wiring.mismatch");
    const differences = records(record(error["details"])["differences"]);
    assert.ok(differences.some((item) => item["rule"] === "capability-provider"
      && item["subject"] === "fixture/growth/f003/value"));
  } else {assert.equal(rejection, undefined);}
  checkSelectedRevision(subject);
  const graph = observedGraph(subject);
  const seeds = await observeSeeds(subject);
  const smoke = subject.variant === "baseline" ? await observeSmoke(subject) : undefined;
  await writeFile(`runtime-${subject.variant}.json`, `${JSON.stringify({
    size: subject.size, variant: subject.variant, status: "passed", prepareMs: subject.prepareMs,
    graph, seeds, smoke, wrongProviderRejected: subject.variant === "wrong-provider",
    scope: "installed nested private TEST module graph; no product performance or profile adoption",
  }, null, 2)}\n`);
}
