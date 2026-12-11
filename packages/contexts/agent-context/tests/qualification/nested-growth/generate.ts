import assert from "node:assert/strict";
import { generateInput, generateLeaf, leafName, writeSource } from "./generate-leaves.ts";

async function generateSummary(root: string, size: number): Promise<void> {
  const names = Array.from({ length: size }, (_, index) => leafName(index));
  const last = leafName(size - 1);
  await writeSource(root, "src/features/manifest/features/summary/composition/summary.contracts.ts", [
    ...names.map((name, index) => `import type { FeatureCapabilities as F${index}, FeatureContracts as C${index} } from "../features/${name}/composition/${name}.contracts.js";`),
    `export type SummaryContracts = ${names.map((_, index) => `C${index}`).join(" | ")};`,
    "export interface SummaryCapabilities extends",
    names.map((_, index) => `  F${index}`).join(",\n") + " {}",
    `export type LastCapabilities = F${size - 1};`,
    `export type LastContracts = C${size - 1};`,
  ].join("\n"));
  await writeSource(root, "src/features/manifest/features/summary/composition/summary.group.ts", [
    'import { group } from "@get-modular/assembly";',
    ...names.map((name, index) => `import { featureGroup as G${index} } from "../features/${name}/composition/${name}.group.js";`),
    `import { entry as last } from "../features/${last}/composition/${last}.group.js";`,
    'import { seedInput } from "../features/f000/composition/f000.group.js";',
    `export const featureGroup = group("summary", [${names.map((_, index) => `G${index}`).join(", ")}]);`,
    "export const inputs = { seed: seedInput };",
    "export const roots = { last };",
  ].join("\n"));
  await writeSource(root, "src/features/manifest/features/summary/contracts/value.ts",
    `export type { Value } from "../features/${last}/contracts/value.js";`);
}

async function generateAncestors(root: string): Promise<void> {
  await writeSource(root, "src/features/manifest/features/audit/contracts/audit.ts",
    "export interface AuditLabel { readonly label: (value: number) => string; }");
  await writeSource(root, "src/features/manifest/features/audit/application/audit.ts",
    'export function audit(value: number): string { return `audit:${value}`; }');
  await writeSource(root, "src/features/manifest/features/audit/composition/audit.contracts.ts", `import { defineContract } from "@get-modular/assembly";
import type { CapabilitiesOf } from "@get-modular/assembly";
import type { AuditLabel } from "../contracts/audit.js";
export const AuditContract = defineContract<AuditLabel>()({ id: "fixture/growth/audit", revision: 1 });
export type AuditContracts = typeof AuditContract;
export interface AuditCapabilities extends CapabilitiesOf<AuditContracts> {}`);
  await writeSource(root, "src/features/manifest/contracts/value.ts",
    'export type { Value } from "../features/summary/contracts/value.js";');
  await writeSource(root, "src/features/manifest/application/api.ts",
    'export { audit } from "../features/audit/application/audit.js";');
  await writeSource(root, "src/features/manifest/composition/manifest.contracts.ts", `import type { SummaryCapabilities, SummaryContracts, LastCapabilities as ChildLast, LastContracts as ChildContracts } from "../features/summary/composition/summary.contracts.js";
import type { AuditCapabilities, AuditContracts } from "../features/audit/composition/audit.contracts.js";
export type ManifestContracts = SummaryContracts | AuditContracts;
export interface ManifestCapabilities extends SummaryCapabilities, AuditCapabilities {}
export type LastCapabilities = ChildLast;
export type LastContracts = ChildContracts;`);
  await writeSource(root, "src/features/manifest/composition/manifest.group.ts", `import { group } from "@get-modular/assembly";
import { featureGroup as summary, roots as childRoots, inputs as childInputs } from "../features/summary/composition/summary.group.js";
export const featureGroup = group("manifest", [summary]);
export const roots = childRoots;
export const inputs = childInputs;`);
  await writeSource(root, "src/composition/growth.root.ts", `import type { Assembly } from "@get-modular/assembly";
import type { ManifestCapabilities } from "../features/manifest/composition/manifest.contracts.js";
import { featureGroup, roots as selectedRoots, inputs as selectedInputs } from "../features/manifest/composition/manifest.group.js";
export interface HostCapabilities extends ManifestCapabilities {}
export const modules = [featureGroup] as const;
export const roots = selectedRoots;
export const inputs = selectedInputs;
export function compose(api: Assembly<HostCapabilities>, measuredModules: typeof modules = modules, measuredRoots: typeof roots = roots) {
  return api.prepare({ profileId: "fixture/growth/nested", modules: measuredModules, roots: measuredRoots, inputs });
}`);
}

/** Preserve the complete G descriptor workload inside real private feature owners. */
export async function generateNestedSource(root: string, size: number): Promise<void> {
  assert.ok([8, 100, 500, 1000].includes(size), "Unsupported nested growth size");
  for (let index = 0; index < size; index += 1) {await generateLeaf(root, index);}
  await generateInput(root);
  await generateSummary(root, size);
  await generateAncestors(root);
}
