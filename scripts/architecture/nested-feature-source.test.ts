import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFile, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { STANDARD } from "@agent-teams/feature-module-standard";
import type { DiagnosticCode, NodeReport } from "@agent-teams/feature-module-standard/node";
import {
  assertFixtureRestored,
  fixtureFiles,
  fixturePaths,
  inspectFixture,
  withNestedFixture,
  writeFixtureFiles,
} from "./nested-feature-source-fixture.ts";

function assertComplete(report: NodeReport): void {
  assert.deepEqual(report.parseFailures, []);
  assert.deepEqual(report.unresolved, []);
  assert.deepEqual(report.unresolvedRuntimeReferences, []);
}

function assertPositive(report: NodeReport): void {
  assertComplete(report);
  assert.equal(report.ok, true, JSON.stringify(report.diagnostics));
  assert.deepEqual(report.diagnostics, []);
  assert.deepEqual(report.budgetWarnings, []);
  assert.deepEqual(
    Object.fromEntries(
      report.features.map(({ id, parent, depth }) => [id, { parent: parent ?? null, depth }]),
    ),
    {
      exporter: { parent: null, depth: 1 },
      manifest: { parent: null, depth: 1 },
      "manifest/audit": { parent: "manifest", depth: 2 },
      "manifest/summary": { parent: "manifest", depth: 2 },
      "manifest/summary/format": { parent: "manifest/summary", depth: 3 },
    },
  );
  assert.deepEqual(
    Object.fromEntries(
      report.metrics.map(({ id, sourceFiles, testFiles, subFeatures }) => [
        id,
        { sourceFiles, testFiles, subFeatures },
      ]),
    ),
    {
      exporter: { sourceFiles: 1, testFiles: 1, subFeatures: 0 },
      manifest: { sourceFiles: 3, testFiles: 1, subFeatures: 2 },
      "manifest/audit": { sourceFiles: 2, testFiles: 1, subFeatures: 0 },
      "manifest/summary": { sourceFiles: 3, testFiles: 1, subFeatures: 1 },
      "manifest/summary/format": { sourceFiles: 3, testFiles: 1, subFeatures: 0 },
    },
  );
}

async function installedCohort(): Promise<string> {
  const fmsManifest = fileURLToPath(
    import.meta.resolve("@agent-teams/feature-module-standard/package.json"),
  );
  const foundationManifest = fileURLToPath(
    import.meta.resolve("@agent-teams/engineering-foundation/package.json"),
  );
  const fms: unknown = JSON.parse(await readFile(fmsManifest, "utf8"));
  assert.ok(fms !== null && typeof fms === "object" && "version" in fms);
  assert.equal(fms.version, "0.4.10");
  assert.equal(
    await realpath(
      createRequire(fmsManifest).resolve("@agent-teams/engineering-foundation/package.json"),
    ),
    await realpath(foundationManifest),
  );
  const compiler: unknown = JSON.parse(
    await readFile(createRequire(foundationManifest).resolve("typescript/package.json"), "utf8"),
  );
  assert.ok(compiler !== null && typeof compiler === "object" && "version" in compiler);
  assert.equal(compiler.version, "7.0.2");
  assert.deepEqual(STANDARD, {
    id: "agent-teams.feature-module-standard",
    version: "v1.1",
    digest: "sha256:cfa088ef7396139554fe5e3bcc839271b23299c6b60c569a3a7f1cd7c9f0bc6c",
  });
  const foundation: unknown = JSON.parse(await readFile(foundationManifest, "utf8"));
  assert.ok(foundation !== null && typeof foundation === "object" && "bin" in foundation);
  const bins = foundation.bin;
  assert.ok(bins !== null && typeof bins === "object" && "agent-teams-node-test" in bins);
  const runner = bins["agent-teams-node-test"];
  assert.ok(typeof runner === "string");
  return join(dirname(foundationManifest), runner);
}

await test("installed FMS Node runner qualifies real nested ownership and useful public behavior", async () => {
  const nodeTestCli = await installedCohort();
  await withNestedFixture(async (root) => {
    assertPositive(await inspectFixture(root));
    const result = spawnSync(
      process.execPath,
      [
        nodeTestCli,
        "--contract",
        "test-contract.json",
        "--",
        ...Object.keys(fixtureFiles).filter((file) => file.startsWith("tests/")),
      ],
      { cwd: root, encoding: "utf8", timeout: 10_000, maxBuffer: 1024 * 1024 },
    );
    assert.equal(result.error, undefined, result.stderr);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /5 required identities completed/u);
    await assertFixtureRestored(root);
  });
});

type SourceControl = Readonly<{
  name: string;
  code: DiagnosticCode;
  replacements: Readonly<Record<string, string>>;
  location?: string;
  mentions?: readonly string[];
  absent?: DiagnosticCode;
}>;

const source = (file: string): string => {
  const content = fixtureFiles[file];
  assert.ok(content !== undefined, file);
  return content;
};

const controls: readonly SourceControl[] = [
  {
    name: "nested source rejects a visible sibling importing child private implementation",
    code: "deep-import",
    location: fixturePaths.siblingApi,
    replacements: {
      [fixturePaths.siblingApi]:
        'import { prefix } from "../../summary/application/private.ts";\n' +
        source(fixturePaths.siblingApi),
    },
  },
  {
    name: "nested source rejects external direct access to a grandchild public surface",
    code: "not-visible",
    location: fixturePaths.externalApi,
    replacements: {
      [fixturePaths.externalApi]:
        'import { formatText } from "../../manifest/features/summary/features/format/application/api.ts";\n' +
        source(fixturePaths.externalApi),
    },
  },
  {
    name: "nested source rejects a grandparent assembling the grandchild",
    code: "assembly-misplaced",
    location: fixturePaths.parentComposition,
    replacements: {
      [fixturePaths.parentComposition]:
        'import { createFormatter } from "../features/summary/features/format/composition/index.ts";\n' +
        source(fixturePaths.parentComposition),
    },
  },
  {
    name: "nested source rejects republication that skips the direct child",
    code: "republication-skips-level",
    location: fixturePaths.parentApi,
    replacements: {
      [fixturePaths.parentApi]:
        'export { formatText } from "../features/summary/features/format/application/api.ts";\n' +
        source(fixturePaths.parentApi),
    },
  },
  {
    name: "nested source rejects application use of its own composition contract",
    code: "composition-contract-layer",
    location: fixturePaths.parentApi,
    replacements: {
      [fixturePaths.parentApi]:
        'import type { ManifestOptions } from "../composition/contract.ts";\nexport type LeakedOptions = ManifestOptions;\n' +
        source(fixturePaths.parentApi),
    },
  },
  {
    name: "nested source rejects an observed type-only sibling cycle without inventing a load cycle",
    code: "feature-cycle",
    mentions: ["manifest/summary", "manifest/audit"],
    absent: "load-cycle",
    replacements: {
      [fixturePaths.childApi]:
        'import type { AuditValue } from "../../audit/application/api.ts";\nexport type SummaryAudit = AuditValue;\n' +
        source(fixturePaths.childApi),
      [fixturePaths.siblingApi]:
        'import type { SummaryValue } from "../../summary/application/api.ts";\nexport type AuditSummary = SummaryValue;\n' +
        source(fixturePaths.siblingApi),
    },
  },
  {
    name: "nested source rejects an observed runtime load cycle between siblings",
    code: "load-cycle",
    mentions: [fixturePaths.childApi, fixturePaths.siblingApi],
    replacements: {
      [fixturePaths.childApi]:
        'import { audit } from "../../audit/application/api.ts";\nexport const inspectAudit = audit;\n' +
        source(fixturePaths.childApi),
      [fixturePaths.siblingApi]:
        'import { summary } from "../../summary/application/api.ts";\nexport const inspectSummary = summary;\n' +
        source(fixturePaths.siblingApi),
    },
  },
];

for (const control of controls) {
  await test(control.name, async () => {
    await withNestedFixture(async (root) => {
      assertPositive(await inspectFixture(root));
      try {
        await writeFixtureFiles(root, control.replacements);
        const rejected = await inspectFixture(root);
        assertComplete(rejected);
        assert.equal(rejected.ok, false);
        assert.ok(
          rejected.diagnostics.some(
            ({ code, severity, path, line, message }) =>
              code === control.code &&
              severity === "error" &&
              (control.location === undefined || (path === control.location && line === 1)) &&
              (control.mentions ?? []).every((subject) => message.includes(subject)),
          ),
          JSON.stringify(rejected.diagnostics),
        );
        if (control.absent !== undefined) {
          assert.equal(
            rejected.diagnostics.some(({ code }) => code === control.absent),
            false,
          );
        }
      } finally {
        await writeFixtureFiles(root, fixtureFiles);
        await assertFixtureRestored(root);
      }
      assertPositive(await inspectFixture(root));
    });
  });
}
