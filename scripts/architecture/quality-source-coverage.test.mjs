import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { parse } from "yaml";
import { checkQualityTopology, QUALITY_TOPOLOGY_PATH } from "./validate-quality-topology.ts";

const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
const foundationRoot = dirname(
  fileURLToPath(import.meta.resolve("@agent-teams/engineering-foundation/package.json")),
);
const foundation = JSON.parse(await readFile(join(foundationRoot, "package.json"), "utf8"));
const cli = join(foundationRoot, foundation.bin["agent-teams-foundation"]);
const profilePath = "architecture/foundation/quality-source-coverage.yaml";
const moduleRoot = "packages/platform/local-host-control";
const admittedRoots = ["packages/contexts/agent-context", "packages/platform/local-host-control"];
const ceiling = (max) => ({
  "max-lines": ["error", { max, skipBlankLines: true, skipComments: true }],
});

async function readJson(root, name) {
  return JSON.parse(await readFile(join(root, name), "utf8"));
}

async function writeJson(root, name, value) {
  await mkdir(join(root, dirname(name)), { recursive: true });
  await writeFile(join(root, name), `${JSON.stringify(value, null, 2)}\n`);
}

async function fixture(action) {
  const root = await mkdtemp(join(tmpdir(), "orchestrator-quality-coverage-"));
  try {
    await mkdir(join(root, "apps"));
    await mkdir(join(root, "tooling"));
    const topology = await readJson(repositoryRoot, QUALITY_TOPOLOGY_PATH);
    for (const name of [
      "package.json",
      "pnpm-workspace.yaml",
      "foundation.config.yaml",
      "architecture/feature-module-standard-profile.json",
      "architecture/package-catalog.yaml",
      profilePath,
      QUALITY_TOPOLOGY_PATH,
      "architecture/foundation/quality-feature-topology.json",
      "toolchain.config.json",
      "tsconfig.tooling.json",
      "scripts/architecture/validate-quality-topology.ts",
      "scripts/architecture/validate-quality-topology.mjs",
      "scripts/architecture/validate-feature-module-standard-profile.mjs",
      "scripts/lint/create-conformance-config.mjs",
      "tooling/architecture-conformance/scripts/check-conformance.ts",
      "tooling/architecture-conformance/scripts/run-advisory-graph.ts",
      "tooling/architecture-conformance/scripts/run-advisory-graph.test.ts",
      "tsconfig.json",
      "tooling/architecture-conformance/package.json",
      "architecture/foundation/source-dependencies.yaml",
      "architecture/foundation/suppression-governance.yaml",
      ".oxlintrc.base.json",
      ".oxlintrc.common.json",
      ".oxlintrc.type-aware.json",
      ...topology.sourceRoots
        .map((sourceRoot) => sourceRoot.slice(0, -4))
        .flatMap((packageRoot) =>
          ["src", "tests", "package.json", "tsconfig.json"].map((leaf) => `${packageRoot}/${leaf}`),
        ),
    ]) {
      await mkdir(join(root, dirname(name)), { recursive: true });
      await cp(join(repositoryRoot, name), join(root, name), {
        recursive: true,
        filter: (source) => !source.split(/[\\/]/u).includes("node_modules"),
      });
    }
    const stackManifest = fileURLToPath(import.meta.resolve("stack-toolchain/package.json"));
    const stackRequire = createRequire(stackManifest);
    // Copy the exact installed inspection inputs into the disposable root;
    // physical tool ownership must not fall back to an ancestor installation.
    for (const name of ["stack-toolchain", "typescript", "oxlint", "oxlint-tsgolint"]) {
      const source = dirname(
        name === "stack-toolchain" ? stackManifest : stackRequire.resolve(`${name}/package.json`),
      );
      await cp(source, join(root, "node_modules", name), { recursive: true, dereference: true });
    }
    await action(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

function inspect(root) {
  const result = spawnSync(
    process.execPath,
    [cli, "check", "quality.source-coverage", "--consumer", root, "--format", "json"],
    { encoding: "utf8", timeout: 60_000 },
  );
  assert.equal(result.error, undefined, result.stderr);
  return { status: result.status, report: JSON.parse(result.stdout) };
}

test("quality fixture retains every declared tooling input", async () => {
  await fixture(async (root) => {
    const project = await readJson(root, "tsconfig.tooling.json");
    for (const name of project.include) {
      assert.deepEqual(
        await readFile(join(root, name)),
        await readFile(join(repositoryRoot, name)),
      );
      assert.equal(
        (await stat(join(root, name))).mode & 0o777,
        (await stat(join(repositoryRoot, name))).mode & 0o777,
      );
    }
  });
});

test("active coverage binds exact tools, authority, scope and a single full typed route", async () => {
  await checkQualityTopology(repositoryRoot);
  const config = parse(await readFile(join(repositoryRoot, "foundation.config.yaml"), "utf8"));
  assert.equal(config.schemaVersion, 2);
  assert.deepEqual(config.capabilities["quality.source-coverage"], { configPath: profilePath });
  const profile = parse(await readFile(join(repositoryRoot, profilePath), "utf8"));
  assert.equal(profile.schemaVersion, 5);
  assert.equal(profile.topologyPath, QUALITY_TOPOLOGY_PATH);
  assert.equal(profile.toolchainConfigPath, "toolchain.config.json");
  assert.ok(profile.budgetMs > 0);
  assert.equal(profile.lintConfigPath, ".oxlintrc.type-aware.json");
  assert.deepEqual(
    (await readJson(repositoryRoot, "toolchain.config.json")).typecheck.projects
      .filter((path) => path !== "tsconfig.tooling.json")
      .toSorted(),
    admittedRoots.map((root) => `${root}/tsconfig.json`).toSorted(),
  );
  const pkg = await readJson(repositoryRoot, "package.json");
  assert.equal(
    pkg.scripts["quality:coverage:scope"],
    "agent-teams-foundation quality check --consumer . --scope-only",
  );
  assert.equal(pkg.scripts["lint:typed"], "agent-teams-foundation quality check --consumer .");
  assert.equal(
    pkg.scripts.lint,
    "pnpm run lint:fast && pnpm run lint:typed && pnpm run lint:suppressions && pnpm run lint:test",
  );
  assert.equal(pkg.scripts["lint:type-aware:files"], "node scripts/lint/run-type-aware.mjs");
  assert.equal(pkg.scripts["lint:type-aware"], "pnpm run lint:typed");
  assert.deepEqual(profile.scripts, {
    fast: "check:fast",
    full: "check",
    scope: "quality:coverage:scope",
    typed: "lint:typed",
  });
  for (const name of [".oxlintrc.json", ".oxlintrc.type-aware.json"]) {
    const lint = await readJson(repositoryRoot, name);
    assert.equal(lint.options.reportUnusedDisableDirectives, "error");
    assert.equal(lint.options.respectEslintDisableDirectives, false);
  }
});

test("adoption pins the installed Foundation and Docs adapter", async () => {
  const pkg = await readJson(repositoryRoot, "package.json");
  const integration = await readJson(
    repositoryRoot,
    "architecture/foundation/docs-consumer-integration.json",
  );
  assert.equal(
    pkg.devDependencies["@agent-teams/engineering-foundation"],
    integration.cohort.packages.engineeringFoundation.version,
  );
  assert.equal(
    pkg.devDependencies["@agent-teams/docs-protocol-agent-teams"],
    integration.cohort.packages.docsProtocolAgentTeams.version,
  );
  assert.equal(pkg.devDependencies["stack-toolchain"], "0.4.0");
});

test("published coverage accepts the real consumer profile", async () => {
  await fixture(async (root) => {
    const result = inspect(root);
    assert.equal(result.status, 0, JSON.stringify(result.report));
    await checkQualityTopology(root);
    const typed = await readJson(root, ".oxlintrc.type-aware.json");
    // Exact validator inputs may include excluded TypeScript tooling. Keep that
    // closure present while isolating this legacy relaxed test-selector witness
    // from common's independent global TypeScript selector.
    const fixtureCommon = await readJson(root, ".oxlintrc.common.json");
    const typescriptRules = fixtureCommon.overrides.find((entry) =>
      entry.files.includes("**/*.{ts,tsx,mts,cts}"),
    );
    assert.ok(typescriptRules);
    typescriptRules.files = [...typed.overrides[1].files];
    const toolingSelector = "tooling/architecture-conformance/**";
    const legacyBudget = fixtureCommon.overrides.find((entry) =>
      entry.files.includes(toolingSelector),
    );
    assert.ok(legacyBudget, "The synthetic legacy budget selector must exist.");
    assert.equal(legacyBudget.files.filter((file) => file === toolingSelector).length, 1);
    legacyBudget.files = legacyBudget.files.filter((file) => file !== toolingSelector);
    await writeJson(root, ".oxlintrc.common.json", fixtureCommon);
    // Recreate the pre-remediation test-selector closure without weakening assertions.
    await writeJson(root, ".oxlintrc.type-aware.json", {
      ...typed,
      extends: ["./.oxlintrc.common.json", ...typed.extends.slice(1)],
    });
    const legacyBaseline = inspect(root);
    assert.equal(legacyBaseline.status, 0, JSON.stringify(legacyBaseline.report));
    await mkdir(join(root, "scripts/architecture"), { recursive: true });
    await writeFile(
      join(root, "scripts/architecture/benign.test.mjs"),
      "export const benign = true;\n",
    );
    let rejected = inspect(root);
    assert.equal(rejected.status, 2, JSON.stringify(rejected.report));
    assert.equal(rejected.report.capabilities[0].problem.code, "QUALITY_PROFILE_INVALID");
    await writeFile(join(root, "scripts/architecture/benign.ts"), "export const benign = true;\n");
    rejected = inspect(root);
    assert.equal(rejected.status, 2, JSON.stringify(rejected.report));
    await writeJson(root, ".oxlintrc.type-aware.json", typed);
    const corrected = inspect(root);
    assert.equal(corrected.status, 0, JSON.stringify(corrected.report));
    await checkQualityTopology(root);
  });
});

test("published typed closure rejects unclassified selectors and weaker protection", async () => {
  const source = `${moduleRoot}/src/features/host-discovery/application/model/host-discovery.ts`;
  const namedTest = `${moduleRoot}/src/features/host-discovery/application/model/production.test.ts`;
  const tests = `${moduleRoot}/tests/**`;
  const excluded = "scripts/architecture/benign.test.mjs";
  const unknown = "misc/unknown.test.mjs";
  for (const [label, files, rules, status, excludedFiles] of [
    ["unknown", [unknown], ceiling(800), 2],
    ["excluded only", [excluded], ceiling(800), 2],
    ["tests plus excluded", [tests, excluded], ceiling(800), 2],
    ["mixed relaxed", [source, tests], ceiling(800), 1],
    ["mixed production ceiling", [source, tests], ceiling(500), 0],
    ["empty", [], ceiling(800), 2],
    ["unmatched", ["missing-tests/**"], ceiling(800), 2],
    ["emptied by exclusions", [tests], ceiling(800), 2, [tests]],
    ["path alias", [source.replace("/src/", "/src/../src/")], ceiling(800), 1],
    ["correctness off", [tests], { "typescript/no-floating-promises": "off" }, 1],
    ["budget off", [tests], { "max-lines": "off" }, 1],
    ["production weakened", [source], ceiling(501), 1],
    ["production named test", [namedTest], ceiling(800), 1],
    ["excluded correctness", [excluded], { "typescript/no-floating-promises": "error" }, 2],
  ]) {
    await fixture(async (root) => {
      assert.equal(inspect(root).status, 0, `${label}: original baseline`);
      for (const path of [excluded, unknown, namedTest]) {
        await mkdir(join(root, dirname(path)), { recursive: true });
        await writeFile(join(root, path), "export const benign = true;\n");
      }
      assert.equal(inspect(root).status, 0, `${label}: benign-input baseline`);
      const typed = await readJson(root, ".oxlintrc.type-aware.json");
      typed.overrides.push({ files, rules, ...(excludedFiles ? { excludedFiles } : {}) });
      await writeJson(root, ".oxlintrc.type-aware.json", typed);
      const result = inspect(root);
      assert.equal(result.status, status, `${label}: ${JSON.stringify(result.report)}`);
      assert.equal(result.report.outcome, ["passed", "violations", "invalid-input"][status]);
      if (label === "path alias") {
        const diagnostics = result.report.capabilities.flatMap(
          (capability) => capability.diagnostics ?? [],
        );
        const ceilingViolation = diagnostics.find(
          (diagnostic) =>
            diagnostic.ruleId === "quality.source-coverage.protected-setting" &&
            diagnostic.subject === "max-lines:ceiling",
        );
        assert.ok(
          ceilingViolation,
          "Canonical production aliases must retain their protected ceiling",
        );
        assert.ok(
          ceilingViolation.evidence.some(
            ({ kind, value }) => kind === "expected" && value === "500",
          ),
        );
        assert.ok(
          ceilingViolation.evidence.some(({ kind, value }) => kind === "actual" && value === "800"),
        );
      }
    });
  }
  await fixture(async (root) => {
    const typed = await readJson(root, ".oxlintrc.type-aware.json");
    assert.equal(inspect(root).status, 0, "rule-alias baseline");
    await writeJson(root, ".oxlintrc.type-aware.json", {
      ...typed,
      overrides: [...typed.overrides, { files: [tests], rules: { "eslint/max-lines": "off" } }],
    });
    const alias = inspect(root);
    assert.notEqual(alias.status, 0, JSON.stringify(alias.report));
    assert.ok(["violations", "invalid-input"].includes(alias.report.outcome));
    await writeJson(root, "stronger.json", { rules: ceiling(300) });
    typed.extends.push("./stronger.json");
    typed.rules = ceiling(300);
    await writeJson(root, ".oxlintrc.type-aware.json", typed);
    assert.equal(inspect(root).status, 0, "stronger inherited ceiling baseline");
    typed.rules = ceiling(400);
    await writeJson(root, ".oxlintrc.type-aware.json", typed);
    const result = inspect(root);
    assert.equal(result.status, 1, JSON.stringify(result.report));
    assert.match(JSON.stringify(result.report), /protected-setting/u);
  });
});

test("published coverage rejects a test override that also selects unclassified tooling", async () => {
  await fixture(async (root) => {
    await mkdir(join(root, "scripts/architecture"), { recursive: true });
    await writeFile(
      join(root, "scripts/architecture/benign.test.mjs"),
      "export const benign = true;\n",
    );
    assert.equal(
      inspect(root).status,
      0,
      "excluded tooling must not invalidate the protected baseline",
    );
    const typed = await readJson(root, ".oxlintrc.type-aware.json");
    typed.overrides[0].files = ["**/*"];
    await writeJson(root, ".oxlintrc.type-aware.json", typed);
    const result = inspect(root);
    assert.equal(result.status, 2, JSON.stringify(result.report));
    assert.equal(result.report.capabilities[0].problem.code, "QUALITY_PROFILE_INVALID");
  });
});

test("projection rejects omission and source or standard drift", async () => {
  for (const mutate of [
    (value) => {
      value.sourceRoots = [];
    },
    (value) => {
      value.sourceRoots[0] = `${moduleRoot}/missing`;
    },
    (value) => {
      value.packageRoots = [];
    },
    (value) => {
      value.excludedRoots = [...value.excludedRoots, "packages"];
    },
  ]) {
    await fixture(async (root) => {
      const topology = await readJson(root, QUALITY_TOPOLOGY_PATH);
      mutate(topology);
      await writeJson(root, QUALITY_TOPOLOGY_PATH, topology);
      await assert.rejects(checkQualityTopology(root), /projection has drifted/u);
    });
  }
});

test("flat reader projection remains bounded to the adopted v1.1 profile", async () => {
  const authorityPath = "architecture/feature-module-standard-profile.json";
  const authority = await readJson(repositoryRoot, authorityPath);
  const projection = await readJson(repositoryRoot, QUALITY_TOPOLOGY_PATH);
  assert.equal(authority.standard.version, "v1.1");
  assert.equal(projection.standard, undefined);
  assert.deepEqual(
    projection.censusRoots.filter((root) => root !== "tooling"),
    authority.adoption.scope.production_roots,
  );
  assert.deepEqual(projection.excludedRoots, authority.adoption.scope.excluded_roots);
  for (const [key, value] of [
    ["version", "v1"],
    ["path", "docs/architecture/feature-module-standard/unknown.md"],
    ["sha256", "0".repeat(64)],
  ]) {
    await fixture(async (root) => {
      const changed = await readJson(root, authorityPath);
      changed.standard[key] = value;
      await writeJson(root, authorityPath, changed);
      await assert.rejects(
        checkQualityTopology(root),
        /requires the exact accepted FMS v1\.1 authority/u,
      );
    });
  }
});

test("flat reader projection rejects declared or materialized v1.1 constructs", async () => {
  for (const name of ["sub_features", "republications", "composition_contracts", "activation"]) {
    await fixture(async (root) => {
      const authorityPath = "architecture/feature-module-standard-profile.json";
      const authority = await readJson(root, authorityPath);
      authority.adoption.constructs[name] =
        name === "activation" ? "active" : [{ feature: "parent/child" }];
      await writeJson(root, authorityPath, authority);
      await assert.rejects(checkQualityTopology(root), /must remain empty|remain blocked/u);
    });
  }
  for (const [source, expected] of [
    [
      "features/host-discovery/features/child/application/execute.ts",
      /sub-feature materialization/u,
    ],
    ["features/host-discovery/composition/host-discovery.contracts.ts", /composition contracts/u],
    ["composition/host.contracts.ts", /composition contracts/u],
  ]) {
    await fixture(async (root) => {
      const path = join(root, moduleRoot, "src", source);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, "export const value = 1;\n");
      await assert.rejects(checkQualityTopology(root), expected);
    });
  }
});

test("published coverage rejects an unclassified new workspace package", async () => {
  await fixture(async (root) => {
    await writeJson(root, "packages/unclassified/package.json", {
      name: "@fixture/unclassified",
      private: true,
    });
    const result = inspect(root);
    assert.equal(result.status, 1, JSON.stringify(result.report));
    assert.match(JSON.stringify(result.report), /quality\.source-coverage\.source-package/u);
  });
});

test("projection rejects missing production source", async () => {
  await fixture(async (root) => {
    await rm(join(root, moduleRoot, "src"), { recursive: true });
    await assert.rejects(checkQualityTopology(root), /ENOENT/u);
  });
});

test("published coverage rejects missing and non-regular declared inputs", async () => {
  for (const target of [".oxlintrc.type-aware.json", `${moduleRoot}/src`]) {
    await fixture(async (root) => {
      await rm(join(root, target), { recursive: true });
      const missing = inspect(root);
      assert.notEqual(missing.status, 0, JSON.stringify(missing.report));
      assert.equal(missing.report.outcome, "invalid-input");
    });
  }
  await fixture(async (root) => {
    await rm(join(root, ".oxlintrc.type-aware.json"));
    await mkdir(join(root, ".oxlintrc.type-aware.json"));
    const unreadable = inspect(root);
    assert.notEqual(unreadable.status, 0, JSON.stringify(unreadable.report));
    assert.equal(unreadable.report.outcome, "invalid-input");
  });
});

test("installed typed gate rejects an unknown assertion bridge by default", async () => {
  await fixture(async (root) => {
    for (const name of ["pnpm-lock.yaml", "tsconfig.json"]) {
      await cp(join(repositoryRoot, name), join(root, name));
    }
    const store = spawnSync("pnpm", ["store", "path"], {
      cwd: repositoryRoot,
      encoding: "utf8",
      timeout: 60_000,
    });
    assert.equal(store.error, undefined, store.stderr);
    assert.equal(store.status, 0, `${store.stdout}${store.stderr}`);
    const storePath = store.stdout.trim();
    assert.ok(storePath, "The root install's effective pnpm store path must be nonempty.");
    const installed = spawnSync(
      "pnpm",
      ["install", "--frozen-lockfile", "--offline", "--store-dir", storePath],
      { cwd: root, encoding: "utf8", timeout: 60_000 },
    );
    assert.equal(installed.error, undefined, installed.stderr);
    assert.equal(installed.status, 0, `${installed.stdout}${installed.stderr}`);
    const source = `${moduleRoot}/src/features/host-discovery/application/model/host-discovery.ts`;
    const original = await readFile(join(root, source), "utf8");
    const runTyped = () =>
      spawnSync(
        process.execPath,
        [cli, "quality", "check", "--consumer", root, "--format", "json"],
        {
          encoding: "utf8",
          timeout: 60_000,
        },
      );
    const baseline = runTyped();
    assert.equal(baseline.error, undefined, baseline.stderr);
    assert.equal(baseline.status, 0, `${baseline.stdout}${baseline.stderr}`);
    await writeFile(
      join(root, source),
      `${original}\nexport const unsafeBridge = ('unchecked' as unknown) as { value: string };\n`,
    );
    const result = runTyped();
    assert.equal(result.error, undefined, result.stderr);
    assert.equal(result.status, 1, result.stdout);
    const report = JSON.parse(result.stdout);
    assert.ok(
      report.capabilities[0].diagnostics.some(
        ({ ruleId }) => ruleId === "quality.source-coverage.explicit-unknown",
      ),
      JSON.stringify(report),
    );
    await writeFile(
      join(root, source),
      `${original}\nexport const safeBridge: { value: string } = { value: 'checked' };\n`,
    );
    const corrected = runTyped();
    assert.equal(corrected.error, undefined, corrected.stderr);
    assert.equal(corrected.status, 0, `${corrected.stdout}${corrected.stderr}`);
  });
});
