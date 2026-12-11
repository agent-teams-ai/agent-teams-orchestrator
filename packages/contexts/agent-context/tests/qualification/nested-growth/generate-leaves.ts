import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

// Current ADR-0041 recipe, derived from Get Modular 2b81678's growth/generate.ts.
// The complete predecessor unions, arithmetic and independent fixed edits remain.
export const leafContainer = "src/features/manifest/features/summary/features";
export const leafName = (index: number): string => `f${String(index).padStart(3, "0")}`;

export async function writeSource(root: string, path: string, source: string): Promise<void> {
  const destination = join(root, path);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, `${source}\n`);
}

export async function generateLeaf(root: string, index: number): Promise<void> {
  const name = leafName(index);
  const base = `${leafContainer}/${name}`;
  const previous = index === 0 ? [] : [...new Set([index - 1, Math.floor(index / 2)])].toSorted((a, b) => a - b);
  await writeSource(root, `${base}/contracts/value.ts`,
    `export interface Value { readonly read: () => number; }${index === 0 ? "\nexport interface Seed { readonly read: () => number; }" : ""}`);
  await writeSource(root, `${base}/application/ports/value.ts`,
    "export interface ValueForRead { readonly read: () => number; }");
  const fields = index === 0 ? ["readonly seed: ValueForRead"] : previous.map(prior => `readonly p${prior}: ValueForRead`);
  const arithmetic = index === 0 ? "31 * deps.seed.read() + 1"
    : `17 * ${index + 1} + ${previous.map(prior => `${prior + 1} * deps.p${prior}.read()`).join(" + ")}`;
  await writeSource(root, `${base}/application/use-cases/read-value.ts`, `import type { ValueForRead } from "../ports/value.js";
export function readValue(deps: { ${fields.join("; ")} }, _input: void): number {
  return (${arithmetic}) % 1000003;
}`);
  const contracts = [
    'import { defineContract } from "@get-modular/assembly";',
    'import type { CapabilitiesOf } from "@get-modular/assembly";',
    `import type { Value${index === 0 ? ", Seed" : ""} } from "../contracts/value.js";`,
    ...previous.map(prior => `import type { FeatureContracts as C${prior} } from "../../${leafName(prior)}/composition/${leafName(prior)}.contracts.js";`),
    `export const ValueContract = defineContract<Value>()({ id: "fixture/growth/${name}/value", revision: 1 });`,
  ];
  if (index === 0) {contracts.push('export const SeedContract = defineContract<Seed>()({ id: "fixture/growth/seed", revision: 1 });');}
  contracts.push(`export type FeatureContracts = typeof ValueContract${index === 0 ? " | typeof SeedContract" : previous.map(prior => ` | C${prior}`).join("")};`,
    "export interface FeatureCapabilities extends",
    ...previous.map(prior => `  CapabilitiesOf<C${prior}>,`),
    `  CapabilitiesOf<typeof ValueContract${index === 0 ? " | typeof SeedContract" : ""}> {}`);
  await writeSource(root, `${base}/composition/${name}.contracts.ts`, contracts.join("\n"));
  await writeSource(root, `${base}/composition/value.declaration.ts`, [
    'import { required } from "@get-modular/core";',
    'import { declareModule } from "@get-modular/assembly";',
    `import { ValueContract${index === 0 ? ", SeedContract" : ""} } from "./${name}.contracts.js";`,
    ...previous.map(prior => `import { ValueContract as C${prior} } from "../../${leafName(prior)}/composition/${leafName(prior)}.contracts.js";`),
    "export const declaration = declareModule({",
    `  moduleId: "fixture/growth/${name}", implementationId: "fixture/growth/${name}/default",`,
    `  owner: { authority: "fixture", path: ["growth", "manifest", "summary", "${name}"] },`,
    "  provides: [ValueContract.provide()],",
    `  slots: [${index === 0 ? 'SeedContract.slot("seed", required())' : previous.map(prior => `C${prior}.slot("p${prior}", required())`).join(", ")}],`,
    "});",
  ].join("\n"));
  const mappings = index === 0 ? "seed: { read: () => deps.seed.read() }"
    : previous.map(prior => `p${prior}: { read: () => deps.p${prior}.read() }`).join(", ");
  await writeSource(root, `${base}/composition/value.module.ts`, `import { implement } from "@get-modular/assembly";
import type { ModuleFactory } from "@get-modular/assembly";
import type { FeatureCapabilities } from "./${name}.contracts.js";
import { declaration } from "./value.declaration.js";
import { readValue } from "../application/use-cases/read-value.js";
import type { Value } from "../contracts/value.js";
export const factory: ModuleFactory<FeatureCapabilities, typeof declaration, { readonly value: number }> = async (deps) => {
  const value = readValue({ ${mappings} }, undefined);
  const port: Value = { read: () => value };
  return { instance: { value }, capabilities: { "fixture/growth/${name}/value": port } };
};
export const entry = implement<FeatureCapabilities>()(declaration, factory);`);
  await writeSource(root, `${base}/composition/${name}.group.ts`, `import { group } from "@get-modular/assembly";
import { entry } from "./value.module.js";
export { entry } from "./value.module.js";
${index === 0 ? 'export { seedInput } from "./f000.inputs.js";\n' : ""}export const featureGroup = group("${name}", [entry]);`);
}

export async function generateInput(root: string): Promise<void> {
  await writeSource(root, `${leafContainer}/f000/composition/input.declaration.ts`, `import { declareModule } from "@get-modular/assembly";
import { SeedContract } from "./f000.contracts.js";
export const declaration = declareModule({
  moduleId: "fixture/growth/seed-input", implementationId: "fixture/growth/seed-input/default",
  owner: { authority: "fixture", path: ["growth", "manifest", "summary", "f000"] },
  provides: [SeedContract.provide()], slots: [],
});`);
  await writeSource(root, `${leafContainer}/f000/composition/f000.inputs.ts`, `import { input } from "@get-modular/assembly";
import type { FeatureCapabilities } from "./f000.contracts.js";
import { declaration } from "./input.declaration.js";
export const seedInput = input<FeatureCapabilities>()(declaration);`);
}
