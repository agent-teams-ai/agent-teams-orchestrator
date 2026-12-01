import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

type Row = Record<string, unknown>;
function row(value: unknown): Row {
  assert(value !== null && typeof value === "object" && !Array.isArray(value));
  return value as Row;
}
function commit(value: unknown, label: string): string {
  assert(typeof value === "string" && /^(?!0{40}$)[0-9a-f]{40}$/u.test(value),
    `${label} must be the observed nonzero immutable SHA; no default or latest selection`);
  return value;
}
const [selectionPath, outputPath] = process.argv.slice(2);
assert(process.argv.length === 4 && selectionPath && outputPath,
  "Usage: node render-workflow.ts completed-selection.json workflow.yml");
const selection: unknown = JSON.parse(await readFile(selectionPath, "utf8"));
const selected = row(selection);
assert.equal(selected["schemaVersion"], 1);
const physical = row(selected["physicalExecution"]);
assert.equal(physical["sourceRevision"], "1d6a1de8e8ce8767e306077fbf509654177d1eca");
assert.equal(physical["sourceTree"], "17d79051b5a9aa22d165b716a012f10de0a952da");
assert.equal(physical["targetCohort"], "docs-2026-11-29-orchestrator-v6");
const operation = row(selected["orchestratorQ"]);
const revision = commit(operation["currentProtectedAuthorityRevision"], "Central revision");
const tree = commit(operation["currentProtectedAuthorityTree"], "Central tree");
let template = await readFile(fileURLToPath(new URL("./workflow.template.yml", import.meta.url)), "utf8");
for (const [name, value] of [["AUTHORITY_REVISION", revision], ["AUTHORITY_TREE", tree]] as const) {
  const marker = `@@${name}@@`;
  assert.equal(template.split(marker).length, 2, `Exactly one ${name} selection is required`);
  template = template.replace(marker, value);
}
assert(!template.includes("@@"), "Unbound workflow selection");
// Rendering selects literals only. It does not confer authority; the physical
// job checks current protected main before and after every actual managed call.
await writeFile(outputPath, template, { flag: "wx" });
console.log(JSON.stringify({ scope: "local-workflow-render-only", outputPath,
  authorityRevision: revision, authorityTree: tree, remoteChanged: false }));
