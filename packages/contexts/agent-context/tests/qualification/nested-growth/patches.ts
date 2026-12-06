import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { sha256 } from "./evidence.ts";

const leaves = "src/features/manifest/features/summary/features";
export interface Patch {
  readonly path: string;
  readonly before: string;
  readonly after: string;
  readonly beforeSha256: string;
  readonly afterSha256: string;
}

export async function replaceSource(root: string, path: string, beforeText: string, afterText: string): Promise<Patch> {
  const before = await readFile(join(root, path), "utf8");
  assert.equal(before.split(beforeText).length, 2, `Expected one original source fragment: ${path}`);
  const after = before.replace(beforeText, afterText);
  await writeFile(join(root, path), after);
  return { path, before, after, beforeSha256: sha256(before), afterSha256: sha256(after) };
}

export async function restoreSource(root: string, patches: readonly Patch[]): Promise<void> {
  for (const patch of patches.toReversed()) {
    assert.equal(await readFile(join(root, patch.path), "utf8"), patch.after);
    await writeFile(join(root, patch.path), patch.before);
  }
}

export async function leafEdit(root: string, size: number): Promise<readonly Patch[]> {
  return [await replaceSource(root, `${leaves}/f${String(size - 1).padStart(3, "0")}/application/use-cases/read-value.ts`,
    `17 * ${size} + `, `17 * ${size} + 1 + `)];
}

/** The same six G-03 edits; consumer application ports are deliberately unchanged. */
export async function sharedContractEdit(root: string): Promise<readonly Patch[]> {
  const patches: Patch[] = [];
  try {
    patches.push(await replaceSource(root, `${leaves}/f003/contracts/value.ts`, "readonly read:", "readonly readValue:"));
    patches.push(await replaceSource(root, `${leaves}/f003/composition/f003.contracts.ts`, "revision: 1", "revision: 2"));
    patches.push(await replaceSource(root, `${leaves}/f003/composition/value.module.ts`, "const port: Value = { read:", "const port: Value = { readValue:"));
    for (const name of ["f004", "f006", "f007"]) {
      patches.push(await replaceSource(root, `${leaves}/${name}/composition/value.module.ts`, "deps.p3.read()", "deps.p3.readValue()"));
    }
    assert.equal(patches.length, 6);
    return patches;
  } catch (error) { await restoreSource(root, patches); throw error; }
}

export async function wrongProviderEdit(root: string): Promise<readonly Patch[]> {
  const patches: Patch[] = [];
  try {
    patches.push(await replaceSource(root, `${leaves}/f003/composition/value.declaration.ts`,
      'implementationId: "fixture/growth/f003/default"', 'implementationId: "fixture/growth/f003/wrong"'));
    patches.push(await replaceSource(root, `${leaves}/f003/application/use-cases/read-value.ts`, "17 * 4 + ", "17 * 4 + 1 + "));
    return patches;
  } catch (error) { await restoreSource(root, patches); throw error; }
}

export const compilerControls = [
  { name: "complete-descriptor-union", path: `${leaves}/f007/composition/f007.contracts.ts`,
    before: "export type FeatureContracts = typeof ValueContract | C3 | C6;",
    after: "export type FeatureContracts = typeof ValueContract | C3;", expected: "TS2344" },
  { name: "unused-value-conflict", path: "src/features/manifest/composition/manifest.contracts.ts",
    before: "export interface ManifestCapabilities extends SummaryCapabilities, AuditCapabilities {}",
    after: 'import { defineContract } from "@get-modular/assembly";\nimport type { CapabilitiesOf } from "@get-modular/assembly";\nconst Conflicting = defineContract<{ readonly label: (value: number) => number }>()({ id: "fixture/growth/audit", revision: 1 });\nexport interface ManifestCapabilities extends SummaryCapabilities, AuditCapabilities, CapabilitiesOf<typeof Conflicting> {}',
    expected: "TS2320" },
  { name: "unused-revision-conflict", path: "src/features/manifest/composition/manifest.contracts.ts",
    before: "export interface ManifestCapabilities extends SummaryCapabilities, AuditCapabilities {}",
    after: 'import { defineContract } from "@get-modular/assembly";\nimport type { CapabilitiesOf } from "@get-modular/assembly";\nconst Conflicting = defineContract<{ readonly label: (value: number) => string }>()({ id: "fixture/growth/audit", revision: 2 });\nexport interface ManifestCapabilities extends SummaryCapabilities, AuditCapabilities, CapabilitiesOf<typeof Conflicting> {}',
    expected: "TS2320" },
] as const;
