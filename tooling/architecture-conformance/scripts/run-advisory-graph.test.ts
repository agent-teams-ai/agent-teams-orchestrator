import assert from "node:assert/strict";
import test from "node:test";
import { graphViolations, type SourceGraph } from "./run-advisory-graph.ts";

const empty: SourceGraph = {
  files: [],
  edges: [],
  external: [],
  unresolved: [],
  unresolvedRuntimeReferences: [],
  parseFailures: [],
};
await test("graph adapter retains layer and cycle rejection without executing a legacy compiler", () => {
  assert.deepEqual(
    graphViolations({ ...empty, edges: [{ from: "src/domain/a.ts", to: "src/domain/b.ts" }] }, []),
    [],
  );
  for (const [from, to, expected] of [
    ["domain/a.ts", "application/b.ts", "domain-must-not-depend-on-outer-layers"],
    ["application/a.ts", "adapters/b.ts", "application-must-not-depend-on-adapters"],
    ["contracts/a.ts", "domain/b.ts", "contracts-must-not-depend-on-core-or-adapters"],
  ] as const) {
    assert.ok(graphViolations({ ...empty, edges: [{ from, to }] }, []).includes(expected));
  }
  assert.ok(
    graphViolations({ ...empty, edges: [{ from: "a.ts", to: "a.ts" }] }, []).includes(
      "no-circular-dependencies",
    ),
  );
  assert.ok(graphViolations(empty, [["a.ts", "b.ts"]]).includes("no-circular-dependencies"));
});
await test("incomplete parsing or resolution cannot qualify a conformance graph", () => {
  for (const graph of [
    { ...empty, unresolved: [{ from: "a.ts", specifier: "./missing.js" }] },
    { ...empty, parseFailures: ["broken.ts"] },
    { ...empty, unresolvedRuntimeReferences: [{ from: "a.ts", line: 1 }] },
  ]) {
    assert.ok(graphViolations(graph, []).includes("no-unresolvable-dependencies"));
  }
});
