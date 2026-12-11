import assert from "node:assert/strict";

// Independent expectations retain scenario G's useful computation and original
// literal witnesses. This module never imports the generator or the subject.
export const smallSeed17 = Object.freeze([528, 562, 1175, 4717, 22478, 116017, 715089, 24612]);
export const smallSeed23Root = 603377;

export function expectedValues(size: number, seed: number): number[] {
  const values: number[] = [];
  for (let position = 0; position < size; position += 1) {
    let value = position === 0 ? 31 * seed + 1 : 17 * (position + 1);
    for (let earlier = 0; earlier < position; earlier += 1) {
      if (earlier === position - 1 || earlier === Math.floor(position / 2)) {
        const predecessor = values[earlier];
        assert.equal(typeof predecessor, "number");
        assert.ok(predecessor !== undefined);
        value += (earlier + 1) * predecessor;
      }
    }
    values.push(value % 1000003);
  }
  return values;
}

export function expectedInventory(size: number) {
  const callsByFeature: number[] = [];
  let dependencyReads = 0;
  for (let position = 1; position <= size; position += 1) {
    const calls = 1 + 2 * (size - position + 1);
    callsByFeature.push(calls);
    dependencyReads += calls * (position < 4 ? 1 : 2);
  }
  return {
    modules: size, borrowedInputs: 1, declarations: size + 1,
    features: size + 3, groups: size + 2, entriesAndGroups: 2 * size + 2,
    featureDepth: 3, groupDepth: 3, pathNodes: size + 1,
    sourceFiles: 7 * size + 13, sourceEdges: 15 * size + 7,
    sourceRuntimeEdges: 8 * size + 4, externalImports: 7 * size + 7,
    bindings: 2 * size - 3, smokeAttempts: 1 + 2 * size,
    smokeFactoryCalls: size * (size + 2), inputReads: 1 + 2 * size,
    callsByFeature, dependencyReads,
  };
}

export function providerOracleParts(size: number) {
  const parts: { providers: Record<string, string>; roots?: string[] }[] = [];
  for (let index = 0; index < size; index += 1) {
    const feature = `f${String(index).padStart(3, "0")}`;
    const providers: Record<string, string> = {
      [`fixture/growth/${feature}/value`]: `fixture/growth/${feature}/default`,
    };
    if (index === 0) {providers["fixture/growth/seed"] = "fixture/growth/seed-input/default";}
    parts.push({ providers });
  }
  parts.push({ providers: {}, roots: [`fixture/growth/f${String(size - 1).padStart(3, "0")}/default`] });
  return parts;
}

export function expectedSourcePaths(size: number): string[] {
  const parent = "src/features/manifest";
  const summary = `${parent}/features/summary`;
  const audit = `${parent}/features/audit`;
  const paths = [
    "src/composition/growth.root.ts",
    `${parent}/contracts/value.ts`, `${parent}/application/api.ts`,
    `${parent}/composition/manifest.contracts.ts`, `${parent}/composition/manifest.group.ts`,
    `${summary}/contracts/value.ts`, `${summary}/composition/summary.contracts.ts`,
    `${summary}/composition/summary.group.ts`, `${audit}/contracts/audit.ts`,
    `${audit}/application/audit.ts`, `${audit}/composition/audit.contracts.ts`,
    `${summary}/features/f000/composition/input.declaration.ts`,
    `${summary}/features/f000/composition/f000.inputs.ts`,
  ];
  for (let index = 0; index < size; index += 1) {
    const name = `f${String(index).padStart(3, "0")}`;
    for (const file of [
      "contracts/value.ts", "application/ports/value.ts", "application/use-cases/read-value.ts",
      `composition/${name}.contracts.ts`, "composition/value.declaration.ts",
      "composition/value.module.ts", `composition/${name}.group.ts`,
    ]) {paths.push(`${summary}/features/${name}/${file}`);}
  }
  return paths.toSorted();
}

export function expectedFeatureRows(size: number) {
  const rows = [
    { id: "manifest", parent: null, depth: 1, sourceFiles: 4, subFeatures: 2 },
    { id: "manifest/audit", parent: "manifest", depth: 2, sourceFiles: 3, subFeatures: 0 },
    { id: "manifest/summary", parent: "manifest", depth: 2, sourceFiles: 3, subFeatures: size },
  ];
  for (let index = 0; index < size; index += 1) {rows.push({
    id: `manifest/summary/f${String(index).padStart(3, "0")}`, parent: "manifest/summary",
    depth: 3, sourceFiles: index === 0 ? 9 : 7, subFeatures: 0,
  });}
  return rows.toSorted((left, right) => left.id.localeCompare(right.id, "en"));
}
