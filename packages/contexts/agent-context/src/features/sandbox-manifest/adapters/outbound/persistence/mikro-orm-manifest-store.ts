import {
  defineEntity,
  FlushMode,
  IsolationLevel,
  p,
  type InferEntity,
} from "@mikro-orm/core";
import type { EntityManager, MikroORM } from "@mikro-orm/postgresql";
import { SandboxManifestError } from "../../../application/api.js";
import type { ManifestRequestContext } from "../../../application/api.js";
import type { ManifestStore } from "../../../application/ports/manifest-store.js";
import { assertManifest } from "../../../application/manifest-validation.js";
import { manifestFingerprint } from "../../../domain/manifest.js";
import type { ManifestFacts } from "../../../domain/manifest.js";

const ManifestRow = defineEntity({
  name: "SandboxManifestRow",
  schema: "agent_context",
  tableName: "manifests",
  properties: {
    name: p.string().primary(),
    tenantId: p.string().fieldName("tenant_id"),
    projectId: p.string().fieldName("project_id"),
    fingerprint: p.string(),
    facts: p.json<ManifestFacts>().columnType("jsonb"),
    // Keep the exact SQL microsecond value as text. This property is written but
    // intentionally never selected, avoiding node-postgres Date millisecond loss.
    createdAt: p.string().fieldName("created_at").columnType("timestamptz(6)"),
  },
});
const OutboxRow = defineEntity({
  name: "SandboxManifestOutboxRow",
  schema: "agent_context",
  tableName: "outbox",
  properties: {
    eventId: p.string().primary().fieldName("event_id"),
    tenantId: p.string().fieldName("tenant_id"),
    projectId: p.string().fieldName("project_id"),
    resourceName: p.string().fieldName("resource_name"),
    kind: p.string(),
  },
});
type OutboxRowType = InferEntity<typeof OutboxRow>;

function databaseErrorCode(value: unknown, depth = 0): string | undefined {
  if (depth > 2 || value === null || typeof value !== "object") {
    return undefined;
  }
  const code = Object.getOwnPropertyDescriptor(value, "code");
  if (code !== undefined && "value" in code && typeof code.value === "string") {
    return code.value;
  }
  const nested = Object.getOwnPropertyDescriptor(value, "driverException")
    ?? Object.getOwnPropertyDescriptor(value, "cause");
  return nested !== undefined && "value" in nested
    ? databaseErrorCode(nested.value, depth + 1)
    : undefined;
}

/** Preserve safe driver identity for host-side diagnostics without exposing SQL or bound values. */
function safeDatabaseCause(error: unknown): Error {
  const cause = new Error("Database operation failed");
  if (error instanceof Error) {
    cause.name = error.name;
    const frames = error.stack?.split("\n").slice(1);
    if (frames && frames.length > 0) {
      cause.stack = `${cause.name}: ${cause.message}\n${frames.join("\n")}`;
    }
  }
  const code = databaseErrorCode(error);
  if (code !== undefined) {
    Object.defineProperty(cause, "code", { value: code, enumerable: true });
  }
  return cause;
}

/** Explicit metadata consumed by the Host-owned MikroORM instance. */
export const sandboxManifestEntities = [ManifestRow, OutboxRow];

type ManifestEntityManager = EntityManager;

function sqlInstant(value: string): string {
  const us = BigInt(value);
  if (us < -62135596800000000n || us > 253402300799999999n) {
    throw new SandboxManifestError(
      "INVALID_ARGUMENT",
      "Manifest instant outside public calendar range",
    );
  }
  const seconds = us < 0n ? (us - 999999n) / 1000000n : us / 1000000n;
  return `${new Date(Number(seconds * 1000n)).toISOString().slice(0, 19)}.${(us - seconds * 1000000n).toString().padStart(6, "0")}Z`;
}

function storedManifest(value: unknown): value is ManifestFacts {
  if (value === null || typeof value !== "object") {
    return false;
  }
  return (
    "name" in value &&
    typeof value.name === "string" &&
    "workspace" in value &&
    typeof value.workspace === "string" &&
    "agentProfileVersion" in value &&
    typeof value.agentProfileVersion === "string" &&
    "runPolicySnapshot" in value &&
    typeof value.runPolicySnapshot === "string" &&
    "instructionRef" in value &&
    typeof value.instructionRef === "string" &&
    "createdAt" in value &&
    typeof value.createdAt === "string" &&
    (!("roleKey" in value) || typeof value.roleKey === "string") &&
    (!("workSnapshotRef" in value) || typeof value.workSnapshotRef === "string")
  );
}

async function inManifestTransaction<T>(
  orm: MikroORM,
  context: ManifestRequestContext,
  work: (em: ManifestEntityManager) => Promise<T>,
  readOnly = false,
): Promise<T> {
  // A fresh EM per operation prevents identity-map and tenant-context reuse.
  const em = orm.em.fork({ clear: true, useContext: false });
  em.setSessionContext({
    variables: {
      "app.tenant_id": context.tenantId,
      statement_timeout: "5000",
      lock_timeout: "3000",
    },
  });

  try {
    return await em.transactional((transactionEm) => work(transactionEm), {
      clear: true,
      flushMode: FlushMode.COMMIT,
      propagation: "required",
      isolationLevel: readOnly ? IsolationLevel.REPEATABLE_READ : IsolationLevel.READ_COMMITTED,
      readOnly,
    });
  } catch (error) {
    if (error instanceof SandboxManifestError) {
      throw error;
    }
    // A failed COMMIT is intentionally unknown-outcome. The caller retries with
    // the same immutable identity; ON CONFLICT + fingerprint + outbox reconcile it.
    throw new SandboxManifestError(
      "UNAVAILABLE",
      "Manifest persistence requires same-identity reconciliation",
      { cause: safeDatabaseCause(error) },
    );
  } finally {
    em.clear();
  }
}

export function createMikroOrmManifestStore(
  orm: MikroORM,
  nextId: () => string,
): ManifestStore {
  if (orm.config.get("sessionContext") !== "transaction" || orm.config.get("implicitTransactions") === false) {
    throw new Error("Sandbox Manifest requires MikroORM transaction-scoped sessionContext");
  }
  const logger = orm.config.getLogger();
  if (
    logger.isEnabled("query") ||
    logger.isEnabled("query-params") ||
    logger.isEnabled("slow-query")
  ) {
    throw new Error("Sandbox Manifest forbids SQL logging without verified value redaction");
  }

  return {
    read: (context, name) =>
      inManifestTransaction(
        orm,
        context,
        async (em) => {
          const row = await em.findOne(
            ManifestRow,
            { tenantId: context.tenantId, projectId: context.projectId, name },
            { fields: ["facts", "fingerprint"] },
          );
          if (!row) {
            return;
          }
          if (!storedManifest(row.facts)) {
            throw new SandboxManifestError("UNAVAILABLE", "Stored manifest is invalid");
          }
          assertManifest(context, row.facts);
          if (row.facts.name !== name || row.fingerprint !== manifestFingerprint(row.facts)) {
            throw new SandboxManifestError(
              "UNAVAILABLE",
              "Stored manifest identity is inconsistent",
            );
          }
          return structuredClone(row.facts);
        },
        true,
      ),
    seed: (context, manifest) =>
      inManifestTransaction(orm, context, async (em) => {
        const fingerprint = manifestFingerprint(manifest);
        const inserted = await em
          .createQueryBuilder(ManifestRow)
          .insert({
            tenantId: context.tenantId,
            projectId: context.projectId,
            name: manifest.name,
            fingerprint,
            facts: manifest,
            createdAt: sqlInstant(manifest.createdAt),
          })
          .onConflict("name")
          .ignore()
          .returning(["name"])
          .execute<{ name: string }[]>("all");

        const existing = await em.findOne(
          ManifestRow,
          { tenantId: context.tenantId, projectId: context.projectId, name: manifest.name },
          { fields: ["fingerprint"] },
        );
        if (existing?.fingerprint !== fingerprint) {
          throw new SandboxManifestError("CONFLICT", "Immutable manifest name has different facts");
        }

        if (inserted.length > 0) {
          const outbox: OutboxRowType = {
            eventId: nextId(),
            tenantId: context.tenantId,
            projectId: context.projectId,
            resourceName: manifest.name,
            kind: "SandboxManifestCreated",
          };
          await em.insert(OutboxRow, outbox);
        }
      }),
  };
}
