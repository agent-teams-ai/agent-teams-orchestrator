import { readFile } from "node:fs/promises";
import { posix } from "node:path";
import { leafName, writeSource } from "./generate-leaves.ts";

async function measuredLeaf(root: string, index: number): Promise<void> {
  const name = leafName(index);
  const source = `src/features/manifest/features/summary/features/${name}`;
  const path = `tests/features/manifest/features/summary/features/${name}/measure.ts`;
  const relativeSource = posix.relative(posix.dirname(path), source);
  // The public ModuleFactory stays callable at its actual declared types. No
  // invocation through the deliberately erased AnyEntry.factory view is needed.
  await writeSource(root, path, `import { implement } from "@get-modular/assembly";
import { factory } from "${relativeSource}/composition/value.module.js";
import { declaration } from "${relativeSource}/composition/value.declaration.js";
import type { FeatureCapabilities } from "${relativeSource}/composition/${name}.contracts.js";
export function measured(counter: { calls: number; reads: number }) {
  return implement<FeatureCapabilities>()(declaration, async (dependencies, context) => {
    counter.calls += 1;
    const product = await factory(dependencies, context);
    const observed = new Proxy(product.capabilities["fixture/growth/${name}/value"], {
      get(target, property, receiver): unknown {
        const value: unknown = Reflect.get(target, property, receiver);
        if (typeof value !== "function") return value;
        return (...arguments_: unknown[]): unknown => {
          counter.reads += 1;
          return Reflect.apply(value, target, arguments_);
        };
      },
    });
    return { ...product, capabilities: { "fixture/growth/${name}/value": observed } };
  });
}`);
}

async function measuredAncestors(root: string, size: number): Promise<void> {
  const names = Array.from({ length: size }, (_, index) => leafName(index));
  await writeSource(root, "tests/features/manifest/features/summary/measure.ts", [
    'import { group } from "@get-modular/assembly";',
    ...names.map((name, index) => `import { measured as M${index} } from "./features/${name}/measure.js";`),
    "export function measuredSummary() {",
    ...names.map((_, index) => `  const C${index} = { calls: 0, reads: 0 }; const E${index} = M${index}(C${index});`),
    `  const counters = [${names.map((_, index) => `C${index}`).join(", ")}];`,
    `  const featureGroup = group("summary", [${names.map((name, index) => `group("${name}", [E${index}])`).join(", ")}]);`,
    `  return { counters, featureGroup, roots: { last: E${size - 1} } };`,
    "}",
  ].join("\n"));
  await writeSource(root, "tests/features/manifest/measure.ts", `import { group } from "@get-modular/assembly";
import { measuredSummary } from "./features/summary/measure.js";
export function measuredManifest() {
  const summary = measuredSummary();
  return { counters: summary.counters, roots: summary.roots,
    modules: [group("manifest", [summary.featureGroup])] as const };
}`);
}

async function typeWitness(root: string, size: number): Promise<void> {
  const keys = Array.from({ length: size }, (_, index) => JSON.stringify(`fixture/growth/f${String(index).padStart(3, "0")}/value`));
  await writeSource(root, "tests/features/manifest/complete-maps.ts", `import type { CapabilitiesOf, CapabilityContract } from "@get-modular/assembly";
import type { ManifestContracts, LastCapabilities, LastContracts } from "../../../src/features/manifest/composition/manifest.contracts.js";
import type { HostCapabilities } from "../../../src/composition/growth.root.js";
type Assert<T extends true> = T;
type Equal<A, B> = [A] extends [B] ? [B] extends [A] ? true : false : false;
type Keys = "fixture/growth/seed" | ${keys.join(" | ")};
type CompleteChild = Assert<Equal<keyof LastCapabilities, Keys>>;
type CompleteDescriptors = Assert<Equal<keyof CapabilitiesOf<LastContracts>, Keys>>;
type ChildParity = Assert<Equal<LastCapabilities, CapabilitiesOf<LastContracts>>>;
type AncestorParity = Assert<Equal<HostCapabilities, CapabilitiesOf<ManifestContracts>>>;
type UnusedSibling = Assert<Equal<keyof HostCapabilities, Keys | "fixture/growth/audit">>;
type RetainedSeed = Assert<Equal<HostCapabilities["fixture/growth/seed"], CapabilityContract<{ readonly read: () => number }, "fixture/growth/seed/r1">>>;
export type Assertions = CompleteChild | CompleteDescriptors | ChildParity | AncestorParity | UnusedSibling | RetainedSeed;`);
}

export async function generateProbes(root: string, size: number): Promise<void> {
  for (let index = 0; index < size; index += 1) {await measuredLeaf(root, index);}
  await measuredAncestors(root, size);
  await typeWitness(root, size);
  await writeSource(root, "tests/features/manifest/oracle.ts", await readFile(new URL("./oracle.ts", import.meta.url), "utf8"));
  await writeSource(root, "tests/features/manifest/runtime-support.ts", await readFile(new URL("./runtime.ts", import.meta.url), "utf8"));
  await writeSource(root, "tests/features/manifest/runtime.ts", `import { assemblyFor, entriesOf } from "@get-modular/assembly";
import { smoke } from "@get-modular/conformance";
import * as root from "../../../src/composition/growth.root.js";
import { audit } from "../../../src/features/manifest/application/api.js";
import { measuredManifest } from "./measure.js";
import { qualifyRuntime } from "./runtime-support.js";
const started = performance.now();
const preparation = await root.compose(assemblyFor<root.HostCapabilities>());
const prepareMs = performance.now() - started;
if (preparation.status !== "prepared") throw new Error("Nested profile did not prepare");
await qualifyRuntime({
  size: ${size}, variant: process.argv[2] ?? "baseline", modules: root.modules,
  declarations: [...entriesOf(root.modules).map((entry) => entry.declaration), root.inputs.seed.declaration],
  composition: preparation.composition, prepareMs, audit,
  run: (seed, resources) => preparation.prepared.run({ scope: resources,
    inputs: { seed: { "fixture/growth/seed": { read: () => seed } } } }),
  async smoke() {
    const measured = measuredManifest(); let inputReads = 0;
    const steps = await smoke({ api: assemblyFor<root.HostCapabilities>(),
      compose: (api) => root.compose(api, measured.modules, measured.roots),
      inputs: { seed: { "fixture/growth/seed": { read: () => { inputReads += 1; return 17; } } } },
    });
    return { steps, counters: measured.counters, inputReads, modules: measured.modules };
  },
});`);
}
