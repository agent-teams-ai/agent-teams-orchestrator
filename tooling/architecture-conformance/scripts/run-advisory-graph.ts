import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repositoryRoot = fileURLToPath(new URL("../../../", import.meta.url));
export interface SourceGraph {
  readonly files: readonly string[];
  readonly edges: readonly { readonly from: string; readonly to: string }[];
  readonly external: readonly { readonly from: string; readonly specifier: string }[];
  readonly unresolved: readonly { readonly from: string; readonly specifier: string }[];
  readonly unresolvedRuntimeReferences: readonly unknown[];
  readonly parseFailures: readonly string[];
}
interface SourceGraphApi {
  observeSourceGraph(input: {
    readonly consumerRoot: string;
    readonly roots: readonly string[];
  }): Promise<SourceGraph>;
  stronglyConnectedComponents(edges: SourceGraph["edges"]): readonly (readonly string[])[];
}
function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function sourceGraphApi(value: unknown): value is SourceGraphApi {
  return (
    record(value) &&
    typeof value["observeSourceGraph"] === "function" &&
    typeof value["stronglyConnectedComponents"] === "function"
  );
}
async function loadSourceGraph(root: string): Promise<SourceGraphApi> {
  const manifestPath = join(root, "node_modules/@agent-teams/engineering-foundation/package.json");
  const manifest: unknown = JSON.parse(readFileSync(manifestPath, "utf8"));
  assert.ok(
    record(manifest) &&
      manifest["name"] === "@agent-teams/engineering-foundation" &&
      typeof manifest["version"] === "string" &&
      /^4\.\d+\.\d+$/u.test(manifest["version"]),
    "Graph observation requires the selected root Foundation 4 package.",
  );
  const compiler: unknown = JSON.parse(
    readFileSync(createRequire(manifestPath).resolve("typescript/package.json"), "utf8"),
  );
  assert.ok(record(compiler) && typeof compiler["version"] === "string");
  const parts = compiler["version"].split(".").map(Number);
  assert.ok(
    (parts[0] ?? 0) > 7 || (parts[0] === 7 && ((parts[1] ?? 0) > 0 || (parts[2] ?? 0) >= 2)),
    "Graph parser TypeScript must satisfy >=7.0.2 before module evaluation.",
  );
  const exports = manifest["exports"];
  assert.ok(
    record(exports) &&
      record(exports["./source-graph"]) &&
      exports["./source-graph"]["import"] === "./dist/source-graph.js",
    "Missing public source-graph export.",
  );
  const api: unknown = await import(
    pathToFileURL(join(dirname(manifestPath), "dist/source-graph.js")).href
  );
  assert.ok(sourceGraphApi(api), "Incomplete public source-graph API.");
  return api;
}

// Same owned graph rules as the retired TS6 adapter; no consumer parser fork.
const layerRules = [
  {
    name: "domain-must-not-depend-on-outer-layers",
    from: /(^|\/)domain\//u,
    to: /(^|\/)(application|contracts|adapters|composition|projections)\//u,
  },
  {
    name: "application-must-not-depend-on-adapters",
    from: /(^|\/)application\//u,
    to: /(^|\/)(adapters|composition)\//u,
  },
  {
    name: "contracts-must-not-depend-on-core-or-adapters",
    from: /(^|\/)contracts\//u,
    to: /(^|\/)(domain|application|adapters|composition|projections)\//u,
  },
];
export function graphViolations(
  graph: SourceGraph,
  components: readonly (readonly string[])[],
): string[] {
  const violations: string[] = [];
  if (
    components.some((members) => members.length > 1) ||
    graph.edges.some(({ from, to }) => from === to)
  ) {
    violations.push("no-circular-dependencies");
  }
  if (
    graph.unresolved.length ||
    graph.parseFailures.length ||
    graph.unresolvedRuntimeReferences.length
  ) {
    violations.push("no-unresolvable-dependencies");
  }
  for (const rule of layerRules) {
    if (graph.edges.some(({ from, to }) => rule.from.test(from) && rule.to.test(to))) {
      violations.push(rule.name);
    }
  }
  return violations;
}
export async function observeAdvisoryGraph(
  root = repositoryRoot,
  roots: readonly string[] = ["apps", "packages"].filter((name) => existsSync(join(root, name))),
) {
  assert.ok(roots.length, "Graph observation requires source roots.");
  const api = await loadSourceGraph(root);
  const graph = await api.observeSourceGraph({ consumerRoot: root, roots });
  const components = api.stronglyConnectedComponents(graph.edges);
  const unresolvedExternal = graph.external.filter(({ from, specifier }) => {
    try {
      createRequire(join(root, from)).resolve(specifier);
      return false;
    } catch {
      return true;
    }
  });
  return {
    graph,
    components,
    violations: [
      ...graphViolations(graph, components),
      ...(unresolvedExternal.length ? ["no-unresolvable-dependencies"] : []),
    ],
    unresolvedExternal,
  };
}
export function requireCompleteAcyclicGraph(
  report: Awaited<ReturnType<typeof observeAdvisoryGraph>>,
): void {
  assert.deepEqual(
    report.violations,
    [],
    `Dependency graph rejected: ${report.violations.join(", ")}`,
  );
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Production graph findings remain advisory; fixture conformance below is blocking.
  console.log(JSON.stringify(await observeAdvisoryGraph(), null, 2));
}
