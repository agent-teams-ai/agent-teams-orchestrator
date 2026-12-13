import assert from "node:assert/strict";
import test from "node:test";
import type { Pool, PoolClient } from "pg";
import { SandboxManifestError } from "../../../dist/features/sandbox-manifest/application/api.js";
import { createSandboxManifestFeature } from "../../../dist/features/sandbox-manifest/composition/feature-module-factory.js";
import { createMikroOrmManifestStore } from "../../../dist/features/sandbox-manifest/adapters/outbound/persistence/mikro-orm-manifest-store.js";
import { ownedPostgres } from "./pg-fixture.ts";

const enabled = process.env.RUN_CONTEXT_OBSERVATION_PG === "1";

test(
  "MikroORM manifests preserve immutable writes, transaction-local RLS, exact timestamps, outbox atomicity and recovery",
  { skip: !enabled, timeout: 90000 },
  async () => {
    const cluster = await ownedPostgres();
    let owner = cluster.owner;
    try {
      let orm = await cluster.createRuntimeOrm();
      let denied = false;
      const context = {
        tenantId: "TEST_tenant",
        projectId: "tenants/TEST_tenant/projects/TEST_project",
        principalId: "TEST_human",
      };
      const authorization = {
        async assertAuthorized() {
          if (denied) {
            throw new Error("TEST revoked");
          }
        },
      };
      const make = (runtimeOrm = orm) =>
        createSandboxManifestFeature({ orm: runtimeOrm, migrationPool: owner, authorization });
      const options = { orm, migrationPool: owner, authorization };
      let feature = createSandboxManifestFeature(options);
      const unsafeLoggingOrm = await cluster.createRuntimeOrm({}, ["query", "query-params"]);
      assert.throws(() => make(unsafeLoggingOrm), /SQL logging/);
      const manifest = {
        name: `${context.projectId}/contextManifests/manifest`,
        workspace: `${context.projectId}/workspaces/workspace`,
        agentProfileVersion: `${context.projectId}/agentProfileVersions/profile`,
        runPolicySnapshot: `${context.projectId}/runPolicySnapshots/policy`,
        instructionRef: "instructions:version-1",
        createdAt: "-1",
      };

      // A later composition must not redirect the original Host activation.
      const otherPool = cluster.createDirectPool();
      options.orm = unsafeLoggingOrm;
      options.migrationPool = otherPool;
      assert.equal(Object.isFrozen(feature), true);
      assert.equal(Object.isFrozen(feature.api), true);
      await feature.migrate();
      assert.equal(otherPool.totalCount, 0, "migration must retain its original owner pool");
      await owner.query("GRANT USAGE ON SCHEMA agent_context TO test_runtime");
      await owner.query(
        "GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA agent_context TO test_runtime",
      );
      await Promise.all([
        feature.seedManifest(context, manifest),
        feature.seedManifest(context, { ...manifest }),
      ]);
      assert.deepEqual(await feature.api.getManifest(context, { name: manifest.name }), manifest);
      const hostileContext = {
        ...context,
        tenantId: "TEST_tenant' OR 1=1 --",
      };
      const hostileRead = await createMikroOrmManifestStore(orm, () => "TEST_event")
        .read(hostileContext, manifest.name);
      assert.equal(hostileRead, undefined, "formatted tenant values must be safely escaped and denied by RLS");
      assert.equal(
        (await owner.query("SELECT count(*)::text AS count FROM agent_context.outbox"))
          .rows[0].count,
        "1",
      );
      assert.equal(
        (
          await owner.query(
            "SELECT to_char(created_at AT TIME ZONE 'UTC','YYYY-MM-DD HH24:MI:SS.US') AS instant FROM agent_context.manifests",
          )
        ).rows[0].instant,
        "1969-12-31 23:59:59.999999",
      );
      await assert.rejects(
        () => feature.seedManifest(context, { ...manifest, instructionRef: "other-version" }),
        { code: "CONFLICT" },
      );
      await assert.rejects(
        () => feature.seedManifest(context, { ...manifest, workspace: "/real/user/project" }),
        { code: "INVALID_ARGUMENT" },
      );
      const missingInstruction = { ...manifest };
      Object.defineProperty(missingInstruction, "instructionRef", {
        value: undefined,
        enumerable: true,
      });
      await assert.rejects(
        () => feature.seedManifest(context, missingInstruction),
        { code: "INVALID_ARGUMENT" },
      );
      const extraField = { ...manifest };
      Object.defineProperty(extraField, "rawPrompt", {
        value: "must never become manifest content",
        enumerable: true,
      });
      await assert.rejects(
        () => feature.seedManifest(context, extraField),
        { code: "INVALID_ARGUMENT" },
      );
      denied = true;
      await assert.rejects(
        () => feature.api.getManifest(context, { name: manifest.name }),
        /TEST revoked/,
      );
      denied = false;
      const foreign = {
        tenantId: "foreign",
        projectId: "tenants/foreign/projects/project",
        principalId: "TEST_human",
      };
      await assert.rejects(() => feature.api.getManifest(foreign, { name: manifest.name }), {
        code: "INVALID_ARGUMENT",
      });

      // Reuse one physical connection across tenants: the next transaction must
      // receive its own tenant context rather than inheriting the prior one.
      let reusedConnections = 0;
      const reusedOrm = await cluster.createRuntimeOrm({
        onPoolCreated(pool: Pool) {
          pool.on("connect", () => { reusedConnections += 1; });
        },
      }, false, 1);
      const reusedFeature = make(reusedOrm);
      const foreignName = `${foreign.projectId}/contextManifests/foreign`;
      await assert.rejects(
        () => reusedFeature.api.getManifest(foreign, { name: foreignName }),
        { code: "NOT_FOUND" },
      );
      assert.deepEqual(await reusedFeature.api.getManifest(context, { name: manifest.name }), manifest);
      assert.equal(reusedConnections, 1, "both tenant transactions must reuse the same PostgreSQL connection");

      // Verify RLS and transaction-local state reset on the ORM's own pooled connection.
      const ormPool = await orm.em.getConnection().getNativeClient();
      const client = await ormPool.connect();
      try {
        await client.query("BEGIN");
        await client.query("SELECT set_config('app.tenant_id','foreign',true)");
        assert.equal((await client.query("SELECT * FROM agent_context.manifests")).rowCount, 0);
        assert.equal((await client.query("SELECT * FROM agent_context.outbox")).rowCount, 0);
        await client.query("ROLLBACK");
        const reset = await client.query<{ tenant: string | null }>(
          "SELECT current_setting('app.tenant_id',true) AS tenant",
        );
        assert.ok(reset.rows[0]?.tenant === null || reset.rows[0]?.tenant === "");
      } finally {
        client.release();
      }

      // Close all Host-owned ORM instances before restarting the database process.
      owner = (await cluster.restart()).owner;
      orm = await cluster.createRuntimeOrm();
      feature = make();
      assert.deepEqual(await feature.api.getManifest(context, { name: manifest.name }), manifest);
      await feature.seedManifest(context, manifest);
      assert.equal(
        (await owner.query("SELECT count(*)::text AS count FROM agent_context.outbox"))
          .rows[0].count,
        "1",
      );

      // Simulate the server applying COMMIT while the client loses the acknowledgement.
      let loseCommit = true;
      const lostOrm = await cluster.createRuntimeOrm({
        onPoolCreated(pool: Pool) {
          pool.on("connect", (poolClient: PoolClient) => {
            poolClient.query = new Proxy(poolClient.query, {
              apply: async (target, thisArg, args: unknown[]) => {
                const first = args[0];
                const queryText =
                  typeof first === "string"
                    ? first
                    : first !== null &&
                        typeof first === "object" &&
                        "text" in first &&
                        typeof first.text === "string"
                      ? first.text
                      : "";
                const result: unknown = await Reflect.apply(target, thisArg, args);
                if (queryText.trim().toUpperCase() === "COMMIT" && loseCommit) {
                  loseCommit = false;
                  const error = new Error("TEST committed response lost");
                  poolClient.emit("error", error);
                  throw error;
                }
                return result;
              },
            });
          });
        },
      });
      const committed = {
        ...manifest,
        name: `${context.projectId}/contextManifests/lost-response`,
      };
      await assert.rejects(() => make(lostOrm).seedManifest(context, committed), {
        code: "UNAVAILABLE",
      });
      await feature.seedManifest(context, committed);
      assert.deepEqual(await feature.api.getManifest(context, { name: committed.name }), committed);
      assert.equal(
        (await owner.query("SELECT count(*)::text AS count FROM agent_context.outbox"))
          .rows[0].count,
        "2",
      );

      // An outbox failure must roll back the manifest insert in the same transaction.
      await owner.query(
        "CREATE FUNCTION agent_context.test_reject() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'TEST rollback'; END $$",
      );
      await owner.query(
        "CREATE TRIGGER test_rollback BEFORE INSERT ON agent_context.outbox FOR EACH ROW EXECUTE FUNCTION agent_context.test_reject()",
      );
      const next = { ...manifest, name: `${context.projectId}/contextManifests/failure` };
      await assert.rejects(
        () => feature.seedManifest(context, next),
        (error: unknown) => {
          assert.ok(error instanceof SandboxManifestError);
          assert.equal(error.code, "UNAVAILABLE");
          assert.ok(error.cause instanceof Error);
          assert.equal(error.cause.message, "Database operation failed");
          assert.notEqual(error.cause.message, "TEST rollback");
          return true;
        },
      );
      await assert.rejects(() => feature.api.getManifest(context, { name: next.name }), {
        code: "NOT_FOUND",
      });
    } finally {
      await cluster.stop();
    }
  },
);
