import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cp,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rename,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { parse } from "yaml";
import {
  checkQualityTopology,
  deriveQualityTopology,
  QUALITY_TOPOLOGY_PATH,
} from "./validate-quality-topology.ts";

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function record(value: unknown): JsonRecord {
  assert.ok(isRecord(value), "Fixture JSON value must be a record.");
  return value;
}

function records(value: unknown): JsonRecord[] {
  assert.ok(
    Array.isArray(value) && value.every(isRecord),
    "Fixture JSON value must be a record list.",
  );
  return value;
}

function text(value: unknown): string {
  assert.ok(typeof value === "string", "Fixture JSON value must be a string.");
  return value;
}

function strings(value: unknown): string[] {
  assert.ok(
    Array.isArray(value) && value.every((entry: unknown) => typeof entry === "string"),
    "Fixture JSON value must be a string list.",
  );
  return value;
}

const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
const foundationRoot = dirname(
  fileURLToPath(import.meta.resolve("@agent-teams/engineering-foundation/package.json")),
);
const foundation = await readJson(foundationRoot, "package.json");
const cli = join(foundationRoot, text(record(foundation["bin"])["agent-teams-foundation"]));
const stackRoot = dirname(fileURLToPath(import.meta.resolve("stack-toolchain/package.json")));
const profilePath = "architecture/foundation/quality-source-coverage.yaml";
const moduleRoot = "packages/platform/local-host-control";
const admittedRoots = ["packages/contexts/agent-context", "packages/platform/local-host-control"];
const manifestTestPackageRoot = "packages/contexts/agent-context/tests/qualification/sandbox-manifest";
const manifestSummaryTestPackageRoots = ["contract", "concise", "lines"].map(
  (name) => `packages/contexts/agent-context/tests/qualification/manifest-summary-authors/${name}`,
);
function canonicalRelativePath(root: string, value: unknown, label: string): string {
  assert.ok(
    typeof value === "string" &&
      value.length > 0 &&
      !isAbsolute(value) &&
      !value.includes("\\") &&
      !value.includes(":") &&
      !Array.from(value).some((character) => {
        const code = character.charCodeAt(0);
        return code < 0x20 || code === 0x7f;
      }) &&
      value.split("/").every((part) => part.length > 0 && part !== "." && part !== ".."),
    `${label} must be a canonical repository-relative path.`,
  );
  const resolved = resolve(root, value);
  const path = relative(root, resolved);
  assert.ok(
    path.length > 0 && path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path),
    `${label} must stay inside its root.`,
  );
  return resolved;
}

async function safeRepositorySource(root: string, value: unknown): Promise<string> {
  const source = canonicalRelativePath(root, value, "Fixture source path");
  const actual = await realpath(source);
  const path = relative(root, actual);
  assert.ok(
    path.length > 0 && path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path),
    "Fixture source symlinks must resolve inside the repository root.",
  );
  return actual;
}

// Windows directory junctions exercise realpath/lstat without requiring file-symlink privileges.
const linkDirectory = (target: string, link: string): Promise<void> =>
  symlink(target, link, process.platform === "win32" ? "junction" : "dir");

async function copyFixtureSource(source: string, destination: string): Promise<void> {
  await cp(source, destination, {
    recursive: true,
    filter: async (candidatePath) => {
      if (candidatePath.split(/[\\/]/u).includes("node_modules")) {
        return false;
      }
      assert.ok(
        !(await lstat(candidatePath)).isSymbolicLink(),
        "Fixture source must not contain nested symbolic links.",
      );
      return true;
    },
  });
}

const ceiling = (max: number) => ({
  "max-lines": ["error", { max, skipBlankLines: true, skipComments: true }],
});

async function readJson(root: string, name: string): Promise<JsonRecord> {
  return record(JSON.parse(await readFile(join(root, name), "utf8")));
}

async function writeJson(root: string, name: string, value: unknown): Promise<void> {
  await mkdir(join(root, dirname(name)), { recursive: true });
  await writeFile(join(root, name), `${JSON.stringify(value, null, 2)}\n`);
}

async function fixture(
  action: (root: string) => Promise<void>,
  sourceRepositoryRoot = repositoryRoot,
): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), "orchestrator-quality-coverage-"));
  try {
    await mkdir(join(root, "apps"));
    await mkdir(join(root, "tooling"));
    const sourceRoot = await realpath(sourceRepositoryRoot);
    const topologySource = await safeRepositorySource(sourceRoot, QUALITY_TOPOLOGY_PATH);
    const topology = record(JSON.parse(await readFile(topologySource, "utf8")));
    const destinationRoot = await realpath(root);
    for (const name of [
      "package.json",
      "pnpm-workspace.yaml",
      "patches/@mikro-orm__core@7.2.13.patch",
      "foundation.config.yaml",
      "architecture/feature-module-standard-profile.json",
      "architecture/package-catalog.yaml",
      "toolchain.config.json",
      profilePath,
      QUALITY_TOPOLOGY_PATH,
      ...records(topology["derivedFrom"]).map(({ path }) => text(path)),
      "architecture/foundation/source-dependencies.yaml",
      "architecture/foundation/suppression-governance.yaml",
      ".oxlintrc.base.json",
      ".oxlintrc.common.json",
      ".oxlintrc.type-aware.json",
      ...strings(topology["packageRoots"])
        .filter((packageRoot) => packageRoot !== ".")
        .map((packageRoot) => `${packageRoot}/package.json`),
      ...strings(topology["sourceRoots"]),
      ...strings(topology["testRoots"]),
      ...strings(topology["sourceRoots"]).map((moduleSourceRoot) => `${dirname(moduleSourceRoot)}/tsconfig.json`),
      // The isolated typed gate must use the same test project as the real workspace.
      "packages/contexts/agent-context/tsconfig.test.json",
    ].filter((candidate, index, names) => names.indexOf(candidate) === index)) {
      const source = await safeRepositorySource(sourceRoot, name);
      const destination = canonicalRelativePath(destinationRoot, name, "Fixture destination path");
      await mkdir(dirname(destination), { recursive: true });
      await copyFixtureSource(source, destination);
    }
    // Static scope checks read the consumer's installed Stack preset metadata.
    // The typed execution witness below still performs its own frozen install.
    for (const leaf of ["package.json", "toolchain-manifest.json", "presets"]) {
      const destination = join(root, "node_modules/stack-toolchain", leaf);
      await mkdir(dirname(destination), { recursive: true });
      await cp(join(stackRoot, leaf), destination, { recursive: true });
    }
    await action(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

test("fixture paths reject traversal, absolute paths, and symlink escapes", async () => {
  for (const value of [
    "../package.json",
    "packages/../../etc/passwd",
    "/etc/passwd",
    "C:/runner/secret",
    "packages//context",
    "packages/./context",
  ]) {
    assert.throws(
      () => canonicalRelativePath(repositoryRoot, value, "Fixture path"),
      /canonical repository-relative path/u,
    );
  }
  const root = await mkdtemp(join(tmpdir(), "orchestrator-fixture-root-"));
  const outside = await mkdtemp(join(tmpdir(), "orchestrator-fixture-outside-"));
  try {
    await writeFile(join(outside, "secret.txt"), "outside");
    await linkDirectory(outside, join(root, "escape"));
    await assert.rejects(
      safeRepositorySource(await realpath(root), "escape/secret.txt"),
      /inside the repository root/u,
    );
    const source = join(root, "source");
    await mkdir(source);
    const nested = join(source, "nested-link");
    await linkDirectory(outside, nested);
    await assert.rejects(
      copyFixtureSource(
        await safeRepositorySource(await realpath(root), "source"),
        join(root, "copy"),
      ),
      /must not contain nested symbolic links/u,
    );
    // The topology itself is an input, before its derived fixture paths are copied.
    await mkdir(join(outside, "foundation"));
    await writeFile(join(outside, "foundation/quality-source-topology.json"), "not JSON");
    await linkDirectory(outside, join(root, "architecture"));
    await assert.rejects(
      fixture(
        async () => assert.fail("External topology must not reach the fixture action."),
        root,
      ),
      /inside the repository root/u,
    );
    if (process.platform !== "win32") {
      await rm(nested);
      await symlink(join(outside, "secret.txt"), nested);
      await assert.rejects(
        copyFixtureSource(
          await safeRepositorySource(await realpath(root), "source"),
          join(root, "copy-file"),
        ),
        /must not contain nested symbolic links/u,
      );
    }
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});

function inspect(root: string): { status: number | null; report: JsonRecord } {
  const result = spawnSync(
    process.execPath,
    [cli, "check", "quality.source-coverage", "--consumer", root, "--json"],
    { encoding: "utf8", timeout: 60_000 },
  );
  assert.equal(result.error, undefined, result.stderr);
  return { status: result.status, report: record(JSON.parse(result.stdout)) };
}

test("quality topology rejects package catalog paths outside the repository", async () => {
  await fixture(async (root) => {
    const path = join(root, "architecture/package-catalog.yaml");
    const source = await readFile(path, "utf8");
    const changed = source.replace("path: apps/cli", "path: ../../outside");
    assert.notEqual(changed, source, "expected the canonical app catalog entry");
    await writeFile(path, changed);
    await assert.rejects(checkQualityTopology(root), /canonical repository-relative path/u);
  });
});

test("quality topology refuses external projection inputs and production roots", async () => {
  const outside = await mkdtemp(join(tmpdir(), "orchestrator-quality-outside-"));
  try {
    await fixture(async (root) => {
      if (process.platform === "win32") {
        const architecture = join(root, "architecture");
        const external = join(outside, "architecture");
        await rename(architecture, external);
        await linkDirectory(external, architecture);
        await assert.rejects(
          deriveQualityTopology(root),
          /Quality projection input must resolve inside/u,
        );
      } else {
        const input = join(root, "architecture/package-catalog.yaml");
        const externalInput = join(outside, "catalog.yaml");
        await writeFile(externalInput, await readFile(input));
        await rm(input);
        await symlink(externalInput, input);
        await assert.rejects(
          checkQualityTopology(root),
          /Quality projection input must resolve inside/u,
        );
      }
    });
    await fixture(async (root) => {
      const apps = join(root, "apps");
      await rm(apps, { recursive: true });
      await linkDirectory(outside, apps);
      await assert.rejects(
        checkQualityTopology(root),
        /Quality production root must resolve inside/u,
      );
    });
    await fixture(async (root) => {
      const projection = join(root, QUALITY_TOPOLOGY_PATH);
      if (process.platform === "win32") {
        const parent = dirname(projection);
        const external = join(outside, "foundation");
        await rename(parent, external);
        await linkDirectory(external, parent);
      } else {
        const externalProjection = join(outside, "projection.json");
        await writeFile(externalProjection, await readFile(projection));
        await rm(projection);
        await symlink(externalProjection, projection);
      }
      await assert.rejects(
        checkQualityTopology(root),
        /Quality topology projection must resolve inside/u,
      );
    });
  } finally {
    await rm(outside, { recursive: true, force: true });
  }
});

test("active coverage binds exact tools, authority, scope and a single full typed route", async () => {
  await checkQualityTopology(repositoryRoot);
  const config = record(
    parse(await readFile(join(repositoryRoot, "foundation.config.yaml"), "utf8")),
  );
  assert.equal(config["schemaVersion"], 2);
  assert.deepEqual(record(config["capabilities"])["quality.source-coverage"], {
    configPath: profilePath,
  });
  const profile = record(parse(await readFile(join(repositoryRoot, profilePath), "utf8")));
  assert.equal(profile["schemaVersion"], 5);
  assert.equal(profile["budgetMs"], 120000);
  assert.equal(profile["topologyPath"], QUALITY_TOPOLOGY_PATH);
  assert.equal(profile["toolchainConfigPath"], "toolchain.config.json");
  assert.equal(Object.hasOwn(profile, "featureProfilePath"), false);
  assert.equal(Object.hasOwn(profile, "compilerProjects"), false);
  assert.equal(profile["lintConfigPath"], ".oxlintrc.type-aware.json");
  const toolchain = await readJson(repositoryRoot, text(profile["toolchainConfigPath"]));
  assert.deepEqual(
    strings(record(toolchain["typecheck"])["projects"]).toSorted(),
    admittedRoots.map((root) => `${root}/tsconfig.json`).toSorted(),
  );
  const pkg = await readJson(repositoryRoot, "package.json");
  const scripts = record(pkg["scripts"]);
  assert.equal(
    scripts["quality:coverage:scope"],
    "agent-teams-foundation quality check --consumer . --scope-only",
  );
  assert.equal(scripts["lint:typed"], "agent-teams-foundation quality check --consumer .");
  assert.equal(
    scripts["lint"],
    "pnpm run lint:fast && pnpm run lint:typed && pnpm run lint:suppressions && pnpm run lint:test",
  );
  assert.equal(scripts["lint:type-aware:files"], "node scripts/lint/run-type-aware.mjs");
  assert.equal(scripts["lint:type-aware"], "pnpm run lint:typed");
  assert.deepEqual(profile["scripts"], {
    fast: "check:fast",
    full: "check",
    scope: "quality:coverage:scope",
    typed: "lint:typed",
  });
  for (const name of [".oxlintrc.json", ".oxlintrc.type-aware.json"]) {
    const lint = await readJson(repositoryRoot, name);
    assert.equal(record(lint["options"])["reportUnusedDisableDirectives"], "error");
    assert.equal(record(lint["options"])["respectEslintDisableDirectives"], false);
  }
});

test("adoption pins the installed Foundation and Docs adapter", async () => {
  const pkg = await readJson(repositoryRoot, "package.json");
  const dependencies = record(pkg["devDependencies"]);
  assert.equal(dependencies["@agent-teams/engineering-foundation"], "4.2.2");
  assert.equal(dependencies["@agent-teams/feature-module-standard"], "0.4.11");
  assert.equal(dependencies["stack-toolchain"], "0.3.1");
  assert.equal(foundation["version"], dependencies["@agent-teams/engineering-foundation"]);
  const stack = await readJson(stackRoot, "package.json");
  assert.equal(stack["version"], dependencies["stack-toolchain"]);
  for (const owner of [foundationRoot, stackRoot]) {
    const require = createRequire(join(owner, "package.json"));
    const compiler = record(
      JSON.parse(await readFile(require.resolve("typescript/package.json"), "utf8")),
    );
    assert.equal(
      compiler["version"],
      "7.0.2",
      `${owner}: real compiler resolution must retain the floor`,
    );
  }
  const foundationRequire = createRequire(join(foundationRoot, "package.json"));
  assert.equal(
    Object.hasOwn(record(foundation["dependencies"]), "@microsoft/api-extractor"),
    false,
  );
  assert.throws(() => foundationRequire.resolve("@microsoft/api-extractor/package.json"), {
    code: "MODULE_NOT_FOUND",
  });
  assert.equal(dependencies["@agent-teams/docs-protocol-agent-teams"], "0.11.0");
  const adapterRoot = dirname(
    fileURLToPath(import.meta.resolve("@agent-teams/docs-protocol-agent-teams/package.json")),
  );
  const adapter = await readJson(adapterRoot, "package.json");
  assert.equal(adapter["version"], dependencies["@agent-teams/docs-protocol-agent-teams"]);
  const managed = await readJson(
    repositoryRoot,
    "scripts/docs/fixtures/managed-recovery-v3/docs-protocol-managed-state.json",
  );
  assert.equal(managed["cohortId"], "docs-2026-12-03-managed-recovery-v3");
  const managedPackages = record(managed["packages"]);
  const managedFoundation = record(managedPackages["engineeringFoundation"]);
  assert.equal(managedFoundation["version"], "4.2.2");
  assert.equal(record(managedPackages["docsProtocolAgentTeams"])["version"], "0.11.0");
  // Preserve the original recovery tuple as historical evidence. Ordinary Docs
  // validation uses the current installed artifacts, not this former managed state.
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
    const typescriptRules = records(fixtureCommon["overrides"]).find((entry) =>
      strings(entry["files"]).includes("**/*.{ts,tsx,mts,cts}"),
    );
    assert.ok(typescriptRules);
    typescriptRules["files"] = [...strings(record(records(typed["overrides"])[1])["files"])];
    await writeJson(root, ".oxlintrc.common.json", fixtureCommon);
    // Recreate the pre-remediation test-selector closure without weakening assertions.
    await writeJson(root, ".oxlintrc.type-aware.json", {
      ...typed,
      extends: ["./.oxlintrc.common.json", ...strings(typed["extends"]).slice(1)],
    });
    assert.equal(inspect(root).status, 0, "pre-remediation disposable baseline must pass");
    await mkdir(join(root, "scripts/architecture"), { recursive: true });
    await writeFile(
      join(root, "scripts/architecture/benign.test.mjs"),
      "export const benign = true;\n",
    );
    let rejected = inspect(root);
    assert.equal(rejected.status, 2, JSON.stringify(rejected.report));
    assert.equal(
      record(record(records(rejected.report["capabilities"])[0])["problem"])["code"],
      "QUALITY_PROFILE_INVALID",
    );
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
  ] as const) {
    await fixture(async (root) => {
      assert.equal(inspect(root).status, 0, `${label}: original baseline`);
      for (const path of [excluded, unknown, namedTest]) {
        await mkdir(join(root, dirname(path)), { recursive: true });
        await writeFile(join(root, path), "export const benign = true;\n");
      }
      assert.equal(inspect(root).status, 0, `${label}: benign-input baseline`);
      const typed = await readJson(root, ".oxlintrc.type-aware.json");
      records(typed["overrides"]).push({
        files,
        rules,
        ...(excludedFiles === undefined ? {} : { excludedFiles }),
      });
      await writeJson(root, ".oxlintrc.type-aware.json", typed);
      const result = inspect(root);
      assert.equal(result.status, status, `${label}: ${JSON.stringify(result.report)}`);
      assert.equal(result.report["outcome"], ["passed", "violations", "invalid-input"][status]);
      if (label === "path alias") {
        const diagnostics = records(result.report["capabilities"]).flatMap((capability) =>
          records(capability["diagnostics"] ?? []),
        );
        const ceilingViolation = diagnostics.find(
          (diagnostic) =>
            diagnostic["ruleId"] === "quality.source-coverage.protected-setting" &&
            diagnostic["subject"] === "max-lines:ceiling",
        );
        assert.ok(
          ceilingViolation,
          "Canonical production aliases must retain their protected ceiling",
        );
        assert.ok(
          records(ceilingViolation["evidence"]).some(
            ({ kind, value }) => kind === "expected" && value === "500",
          ),
        );
        assert.ok(
          records(ceilingViolation["evidence"]).some(
            ({ kind, value }) => kind === "actual" && value === "800",
          ),
        );
      }
    });
  }
  await fixture(async (root) => {
    const typed = await readJson(root, ".oxlintrc.type-aware.json");
    assert.equal(inspect(root).status, 0, "rule-alias baseline");
    await writeJson(root, ".oxlintrc.type-aware.json", {
      ...typed,
      overrides: [
        ...records(typed["overrides"]),
        { files: [tests], rules: { "eslint/max-lines": "off" } },
      ],
    });
    const alias = inspect(root);
    assert.notEqual(alias.status, 0, JSON.stringify(alias.report));
    assert.ok(["violations", "invalid-input"].includes(text(alias.report["outcome"])));
    await writeJson(root, "stronger.json", { rules: ceiling(300) });
    strings(typed["extends"]).push("./stronger.json");
    typed["rules"] = ceiling(300);
    await writeJson(root, ".oxlintrc.type-aware.json", typed);
    assert.equal(inspect(root).status, 0, "stronger inherited ceiling baseline");
    typed["rules"] = ceiling(400);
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
    record(records(typed["overrides"])[0])["files"] = ["**/*"];
    await writeJson(root, ".oxlintrc.type-aware.json", typed);
    const result = inspect(root);
    assert.equal(result.status, 2, JSON.stringify(result.report));
    assert.equal(
      record(record(records(result.report["capabilities"])[0])["problem"])["code"],
      "QUALITY_PROFILE_INVALID",
    );
  });
});

test("projection rejects omission and source or standard drift", async () => {
  for (const mutate of [
    (value: JsonRecord) => {
      value["packageRoots"] = [];
    },
    (value: JsonRecord) => {
      strings(value["sourceRoots"])[0] = `${moduleRoot}/missing`;
    },
    (value: JsonRecord) => {
      record(records(value["derivedFrom"])[0])["sha256"] = "0".repeat(64);
    },
    (value: JsonRecord) => {
      value["censusRoots"] = ["packages"];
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

test("neutral quality topology remains bound to the adopted v1.1 authority", async () => {
  const authorityPath = "architecture/feature-module-standard-profile.json";
  const authority = await readJson(repositoryRoot, authorityPath);
  const projection = await readJson(repositoryRoot, QUALITY_TOPOLOGY_PATH);
  assert.equal(record(authority["standard"])["version"], "v1.1");
  assert.equal(Object.hasOwn(projection, "standard"), false);
  const authorityScope = record(record(authority["adoption"])["scope"]);
  assert.deepEqual(projection["censusRoots"], authorityScope["production_roots"]);
  assert.deepEqual(projection["packageRoots"], [
    ".", ...admittedRoots, manifestTestPackageRoot, ...manifestSummaryTestPackageRoots,
  ].toSorted());
  assert.deepEqual(
    projection["sourceRoots"],
    admittedRoots.map((root) => `${root}/src`),
  );
  assert.deepEqual(
    projection["testRoots"],
    admittedRoots.map((root) => `${root}/tests`),
  );
  assert.deepEqual(projection["excludedRoots"], authorityScope["excluded_roots"]);
  assert.equal(
    records(projection["derivedFrom"]).some(({ path }) => path === authorityPath),
    true,
  );
  for (const testRoot of [manifestTestPackageRoot, ...manifestSummaryTestPackageRoots]) {
    assert.equal(
      records(projection["derivedFrom"]).some(({ path }) => path === `${testRoot}/package.json`),
      true,
    );
    await fixture(async (root) => {
      const path = `${testRoot}/package.json`;
      const manifest = await readJson(root, path);
      manifest["private"] = false;
      await writeJson(root, path, manifest);
      await assert.rejects(deriveQualityTopology(root), /requires a private TEST package/u);
    });
  }
  for (const [key, value] of [
    ["version", "v1"],
    ["path", "docs/architecture/feature-module-standard/unknown.md"],
    ["sha256", "0".repeat(64)],
  ] as const) {
    await fixture(async (root) => {
      const changed = await readJson(root, authorityPath);
      record(changed["standard"])[key] = value;
      await writeJson(root, authorityPath, changed);
      await assert.rejects(
        checkQualityTopology(root),
        /requires the exact accepted FMS v1\.1 authority/u,
      );
    });
  }
});

test("neutral quality topology retains declared and materialized construct guards", async () => {
  for (const name of ["sub_features", "republications", "composition_contracts", "activation"]) {
    await fixture(async (root) => {
      const authorityPath = "architecture/feature-module-standard-profile.json";
      const authority = await readJson(root, authorityPath);
      record(record(authority["adoption"])["constructs"])[name] =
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
  ] as const) {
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
      assert.equal(missing.report["outcome"], "invalid-input");
    });
  }
  await fixture(async (root) => {
    await rm(join(root, ".oxlintrc.type-aware.json"));
    await mkdir(join(root, ".oxlintrc.type-aware.json"));
    const unreadable = inspect(root);
    assert.notEqual(unreadable.status, 0, JSON.stringify(unreadable.report));
    assert.equal(unreadable.report["outcome"], "invalid-input");
  });
});

test("installed typed gate rejects an unknown assertion bridge by default", async () => {
  await fixture(async (root) => {
    const build = spawnSync(
      "pnpm",
      ["--filter", "@agent-teams/agent-context", "build"],
      { cwd: repositoryRoot, encoding: "utf8", timeout: 180_000 },
    );
    assert.equal(build.error, undefined, build.stderr);
    assert.equal(build.status, 0, `${build.stdout}${build.stderr}`);
    await cp(
      join(repositoryRoot, "packages/contexts/agent-context/dist"),
      join(root, "packages/contexts/agent-context/dist"),
      { recursive: true },
    );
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
      spawnSync(process.execPath, [cli, "quality", "check", "--consumer", root, "--json"], {
        encoding: "utf8",
        timeout: 60_000,
      });
    const baseline = runTyped();
    assert.equal(baseline.error, undefined, baseline.stderr);
    let baselineMessage = `${baseline.stdout}${baseline.stderr}`;
    if (baseline.status !== 0) {
      const report = record(JSON.parse(baseline.stdout));
      const capabilities = records(report["capabilities"]);
      const diagnostics = capabilities.flatMap((value) => {
        const raw = record(value)["diagnostics"];
        return Array.isArray(raw) ? raw.filter(isRecord) : [];
      });
      baselineMessage = JSON.stringify(diagnostics.slice(0, 5).map((diagnostic) => {
        const subject = diagnostic["subject"];
        if (typeof subject !== "string") {
          return subject;
        }
        const path = subject.slice(0, subject.lastIndexOf(":"));
        return {
          file: path.slice(path.lastIndexOf("/") + 1),
          rule: subject.slice(subject.lastIndexOf(":") + 1),
        };
      }));
    }
    assert.equal(baseline.status, 0, baselineMessage);
    await writeFile(
      join(root, source),
      `${original}\nexport const unsafeBridge = ('unchecked' as unknown) as { value: string };\n`,
    );
    const result = runTyped();
    assert.equal(result.error, undefined, result.stderr);
    assert.equal(result.status, 1, result.stdout);
    const report = record(JSON.parse(result.stdout));
    assert.ok(
      records(record(records(report["capabilities"])[0])["diagnostics"]).some(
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
