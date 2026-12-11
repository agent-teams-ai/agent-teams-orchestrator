import type { ManifestRequestContext, SandboxManifest } from "@agent-teams/agent-context/api";
import type { Pool } from "pg";

export const context: ManifestRequestContext = {
  tenantId: "TEST_foundation_tenant",
  projectId: "tenants/TEST_foundation_tenant/projects/TEST_foundation_project",
  principalId: "TEST_foundation_driver",
};

export function manifest(id: string): SandboxManifest {
  return {
    name: `${context.projectId}/contextManifests/${id}`,
    workspace: `${context.projectId}/workspaces/TEST_workspace`,
    agentProfileVersion: `${context.projectId}/agentProfileVersions/TEST_profile`,
    runPolicySnapshot: `${context.projectId}/runPolicySnapshots/TEST_policy`,
    instructionRef: "instructions:TEST_version_1",
    createdAt: "1234567",
  };
}

export async function durableEvents(pool: Pool): Promise<readonly string[]> {
  const result = await pool.query<{ event_id: string }>("SELECT event_id FROM agent_context.outbox ORDER BY event_id");
  return result.rows.map((row) => row.event_id);
}

export async function grantFixtureTables(pool: Pool): Promise<void> {
  await pool.query("GRANT USAGE ON SCHEMA agent_context TO test_runtime");
  await pool.query("GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA agent_context TO test_runtime");
}
