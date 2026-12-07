import assert from "node:assert/strict";
import test from "node:test";
import type { Pool, PoolClient } from "pg";
import { createSandboxManifestFeature } from "../../../dist/features/sandbox-manifest/composition/feature-module-factory.js";
import { createMikroOrmManifestStore } from "../../../dist/features/sandbox-manifest/adapters/outbound/persistence/mikro-orm-manifest-store.js";
import { ownedPostgres } from "./pg-fixture.ts";

const enabled = process.env.RUN_CONTEXT_OBSERVATION_PG === "1";

test(
  "MikroORM manifests preserve immutable writes, transaction-local RLS, exact timestamps, outbox atomicity and recovery",
  { skip: !enabled, timeout: 90000 },
  async () => {
    const cluster = await ownedPostgres();
    let pools = { owner: cluster.owner, runtime: cluster.runtime };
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
        createSandboxManifestFeature({ orm: runtimeOrm, migrationPool: pools.owner, authorization });
      let feature = make();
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

      await feature.migrate();
      await pools.owner.query("GRANT USAGE ON SCHEMA agent_context TO test_runtime");
      await pools.owner.query(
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
        .read(hostileContext, manifest.name)
        .catch((error: unknown) => {
          assert.equal((error as { code?: string }).code, "UNAVAILABLE");
          return undefined;
        });
      assert.equal(hostileRead, undefined, "formatted tenant values must not escape into SQL");
      assert.equal(
        (await pools.owner.query("SELECT count(*)::text AS count FROM agent_context.outbox"))
          .rows[0].count,
        "1",
      );
      assert.equal(
        (
          await pools.owner.query(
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

      // Verify RLS and transaction-local state reset on the ORM's own pooled connection.
      const ormPool = await orm.em.getConnection().getNativeClient();
      const client = await ormPool.connect();
      try {
        await client.query("BEGIN");
        await client.query("SELECT set_config('app.tenant_id','foreign',true)");
        assert.equal((await client.query("SELECT * FROM agent_context.manifests")).rowCount, 0);
        await client.query("ROLLBACK");
        const reset = await client.query<{ tenant: string | null }>(
          "SELECT current_setting('app.tenant_id',true) AS tenant",
        );
        assert.ok(reset.rows[0]?.tenant === null || reset.rows[0]?.tenant === "");
      } finally {
        client.release();
      }

      // Close all Host-owned ORM instances before restarting the database process.
      pools = await cluster.restart();
      orm = await cluster.createRuntimeOrm();
      feature = make();
      assert.deepEqual(await feature.api.getManifest(context, { name: manifest.name }), manifest);
      await feature.seedManifest(context, manifest);
      assert.equal(
        (await pools.owner.query("SELECT count(*)::text AS count FROM agent_context.outbox"))
          .rows[0].count,
        "1",
      );

      // Simulate the server applying COMMIT while the client loses the acknowledgement.
      let loseCommit = true;
      const lostOrm = await cluster.createRuntimeOrm({
        onPoolCreated(pool: Pool) {
          pool.on("connect", (client: PoolClient) => {
            const mutable = client as unknown as {
              query: (...args: unknown[]) => Promise<unknown>;
            };
            const originalQuery = mutable.query.bind(client);
            mutable.query = async (...args: unknown[]) => {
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
              const result = await originalQuery(...args);
              if (queryText.trim().toUpperCase() === "COMMIT" && loseCommit) {
                loseCommit = false;
                const error = new Error("TEST committed response lost");
                client.emit("error", error);
                throw error;
              }
              return result;
            };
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
        (await pools.owner.query("SELECT count(*)::text AS count FROM agent_context.outbox"))
          .rows[0].count,
        "2",
      );

      // An outbox failure must roll back the manifest insert in the same transaction.
      await pools.owner.query(
        "CREATE FUNCTION agent_context.test_reject() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'TEST rollback'; END $$",
      );
      await pools.owner.query(
        "CREATE TRIGGER test_rollback BEFORE INSERT ON agent_context.outbox FOR EACH ROW EXECUTE FUNCTION agent_context.test_reject()",
      );
      const next = { ...manifest, name: `${context.projectId}/contextManifests/failure` };
      await assert.rejects(() => feature.seedManifest(context, next), { code: "UNAVAILABLE" });
      await assert.rejects(() => feature.api.getManifest(context, { name: next.name }), {
        code: "NOT_FOUND",
      });
    } finally {
      await cluster.stop([pools.owner, pools.runtime]);
    }
  },
);
