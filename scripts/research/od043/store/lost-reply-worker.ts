import assert from "node:assert/strict";
import { Pool } from "pg";
import { publication } from "./fixture.ts";
import { PostgresInstallationStore } from "./postgres.ts";

// Disposable native TEST publisher. No result is sent back to its caller.
// Restrict this worker to the repository-owned Unix-socket fixture.
const [socket, installationId, tenantId, projectId, targetId, sourceIncarnation] = process.argv.slice(2);
assert.ok(socket !== undefined && socket.startsWith("/") && socket.includes("/TEST-co-pg-") && socket.endsWith("/socket"));
assert.ok(installationId !== undefined && tenantId !== undefined && projectId !== undefined
  && targetId !== undefined && sourceIncarnation !== undefined);
const pool = new Pool({ host: socket, user: "test_runtime", database: "postgres", connectionTimeoutMillis: 3000 });
try {
  const store = new PostgresInstallationStore(pool, { installationId, tenantId, projectId, targetId, sourceIncarnation });
  const initial = await store.read();
  const command = publication(initial, "B", "TEST-lost-reply-B");
  const result = await store.publish(initial.owner, command);
  assert.equal(result.status, "committed");
  // Actual commit has completed, but the publishing process dies before
  // returning any receipt to the caller. No graceful teardown is assumed.
  process.kill(process.pid, "SIGKILL");
} finally {
  await pool.end();
}
