import assert from "node:assert/strict";

export interface CmsFacts {
  readonly sourceRoots: readonly string[];
  readonly compositionFiles: readonly string[];
  readonly runtimeDependencies: readonly string[];
  readonly runtimeAllowedPackages: readonly string[];
  readonly selectedPair: Readonly<Record<string, unknown>>;
}

export function record(value: unknown): Record<string, unknown> {
  assert.ok(value !== null && typeof value === "object" && !Array.isArray(value), "Expected a CMS record");
  return Object.fromEntries(Object.entries(value));
}

export function strings(value: unknown): string[] {
  assert.ok(Array.isArray(value), "Expected a CMS string list");
  const entries: readonly unknown[] = value;
  return entries.map((entry) => {
    assert.ok(typeof entry === "string" && entry.length > 0, "Expected a nonempty CMS string");
    return entry;
  });
}

const selectedStandard = Object.freeze({
  repository: "agent-teams-ai/get-modular",
  path: "docs/architecture/common-assembly.md",
  anchor: "consumer-module-standard",
  commit: "9ead0ae89e8907486f75cf55c8da532fbb235db3",
  sha256: "c54d74ee921f892c0982c7551402e4dcc9b17b5ec10e0d8e5ea191b8756df7e3",
});
const selectedPair = Object.freeze({
  "@get-modular/core": "0.8.0",
  "@get-modular/assembly": "0.8.0",
});

/** Scope of this pending admission, not a generic dependency classifier. */
function sharedMechanism(name: string): boolean {
  return /^(?:@get-modular\/|@extension-foundation\/|live-module-updates(?:$|[/@])|@agent-teams\/sync-(?:foundation|contracts)(?:$|[/@])|awilix(?:$|[/@]))/u.test(name);
}

export function runtimeMechanisms(manifest: unknown): string[] {
  const source = record(manifest);
  return ["dependencies", "peerDependencies", "optionalDependencies"].flatMap((field) => {
    if (source[field] === undefined) {
      return [];
    }
    return Object.entries(record(source[field])).flatMap(([name, specifier]) => {
      assert.ok(typeof specifier === "string");
      const alias = specifier.startsWith("npm:") && sharedMechanism(specifier.slice(4));
      return sharedMechanism(name) || alias ? [name] : [];
    });
  });
}

export function runtimePolicyMechanisms(policy: unknown): string[] {
  const boundaries = record(policy)["boundaries"];
  assert.ok(Array.isArray(boundaries));
  const entries: readonly unknown[] = boundaries;
  return entries.flatMap((entry) => {
    const boundary = record(entry);
    if (boundary["dependencyMode"] === "development") {
      return [];
    }
    const allowed = record(boundary["allow"]);
    return strings(allowed["packages"] ?? []).filter(sharedMechanism);
  });
}

/** The FMS census and Foundation source policy remain the observed authorities. */
export function assertSelectedCms(profile: unknown, facts: CmsFacts): void {
  const source = record(profile);
  assert.equal(source["schemaVersion"], 1);
  assert.equal(source["status"], "selected-not-activated");
  assert.equal(source["owner"], "architecture/composition");
  assert.equal(source["acceptingDecision"], "ADR-0123");
  assert.deepEqual(source["standard"], selectedStandard, "Selected CMS standard drift");
  assert.deepEqual(source["selectedPair"], selectedPair, "Selected GM pair drift");
  assert.deepEqual(facts.selectedPair, selectedPair, "Installed-test catalog selection drift");
  assert.equal(source["featureAuthority"], "architecture/feature-module-standard-profile.json");
  assert.deepEqual(source["packageAuthority"], ["package.json", "pnpm-workspace.yaml", "pnpm-lock.yaml"]);
  assert.deepEqual(source["exceptions"], []);

  const modules = source["modules"];
  assert.ok(Array.isArray(modules));
  const entries: readonly unknown[] = modules;
  const roots: string[] = [];
  const composition: string[] = [];
  for (const entry of entries) {
    const module = record(entry);
    const root = module["sourceRoot"];
    assert.ok(typeof root === "string");
    assert.ok(module["classification"] === "ordinary" || module["classification"] === "migration-pending");
    assert.ok(typeof module["reason"] === "string" && module["reason"].length > 0);
    const surfaces = strings(module["compositionSurfaces"]);
    assert.ok(surfaces.every((path) => path.startsWith(`${root}/`)), "Composition must remain within its owner");
    roots.push(root);
    composition.push(...surfaces);
  }
  assert.deepEqual(roots.toSorted(), [...facts.sourceRoots].toSorted(), "CMS production-root census mismatch");
  assert.deepEqual(composition.toSorted(), [...facts.compositionFiles].toSorted(), "CMS composition inventory mismatch");
  assert.deepEqual(facts.runtimeDependencies, [], "Shared runtime packages require an admitted composition profile");
  assert.deepEqual(facts.runtimeAllowedPackages, [], "Shared runtime imports require an admitted composition profile");
}
