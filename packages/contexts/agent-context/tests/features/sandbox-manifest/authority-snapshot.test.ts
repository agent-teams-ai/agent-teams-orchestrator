import assert from "node:assert/strict";
import test from "node:test";
import { Client, Pool } from "pg";
import { createManifestApi } from "../../../dist/features/sandbox-manifest/application/create-manifest-api.js";
import { createManifestRegistration } from "../../../dist/features/sandbox-manifest/application/register-sandbox-manifest.js";
import { SandboxManifestError } from "../../../dist/features/sandbox-manifest/application/api.js";
import type { ManifestRequestContext, SandboxManifest, SandboxManifestApi } from "../../../dist/features/sandbox-manifest/application/api.js";
import type { ManifestAuthorization, ManifestStore } from "../../../dist/features/sandbox-manifest/application/ports/manifest-store.js";
import { migrateSandboxManifest } from "../../../dist/features/sandbox-manifest/adapters/outbound/persistence/migrations/postgres-migrator.js";
import type { SandboxManifestFeature } from "../../../dist/features/sandbox-manifest/composition/feature-module-factory.js";

test("manifest read and registration retain entry authority while authorization is pending", async () => {
  const scope = {
    tenantId: "TEST_tenant",
    projectId: "tenants/TEST_tenant/projects/TEST_project",
    principalId: "TEST_subject",
  };
  const manifest = {
    name: `${scope.projectId}/contextManifests/one`,
    workspace: `${scope.projectId}/workspaces/one`,
    agentProfileVersion: `${scope.projectId}/agentProfileVersions/one`,
    runPolicySnapshot: `${scope.projectId}/runPolicySnapshots/one`,
    instructionRef: "instructions:one",
    createdAt: "1",
  };
  for (const write of [false, true]) {
    const context = { ...scope };
    const value = { ...manifest };
    const input = { name: manifest.name };
    const { promise: gate, resolve: release } = Promise.withResolvers<null>();
    let observed: unknown;
    const authorization = {
      async assertAuthorized() {
        await gate;
      },
    };
    const operation = write
      ? createManifestRegistration({
          authorization,
          store: {
            async seed(received, facts) {
              observed = { context: received, facts };
            },
          },
        })(context, value)
      : createManifestApi({
          authorization,
          store: {
            async read(received, name) {
              observed = { context: received, name };
              return manifest;
            },
          },
        }).getManifest(context, input);
    context.principalId = "TEST_other";
    context.projectId = "tenants/TEST_tenant/projects/other";
    value.instructionRef = "instructions:changed";
    input.name = `${scope.projectId}/contextManifests/other`;
    release(null);
    await operation;
    assert.deepEqual(
      observed,
      write ? { context: scope, facts: manifest } : { context: scope, name: manifest.name },
    );
  }
});

test("Manifest ports reject narrower implementations during strict typechecking", () => {
  type NarrowContext = ManifestRequestContext & { readonly requiredExtra: true };
  type NarrowAuthorization = {
    assertAuthorized: (context: ManifestRequestContext, action: "context.read", resource: string) => Promise<void>;
  };
  type NarrowRead = {
    read: (context: NarrowContext, name: string) => ReturnType<ManifestStore["read"]>;
  };
  type NarrowSeed = {
    seed: (context: NarrowContext, manifest: SandboxManifest) => Promise<void>;
  };
  type NarrowApi = {
    getManifest: (context: NarrowContext, input: { readonly name: string }) => Promise<SandboxManifest>;
  };
  type NarrowBootstrap = {
    seedManifest: (context: NarrowContext, manifest: SandboxManifest) => Promise<void>;
  };
  const rejected: [
    NarrowAuthorization extends ManifestAuthorization ? false : true,
    NarrowRead extends Pick<ManifestStore, "read"> ? false : true,
    NarrowSeed extends Pick<ManifestStore, "seed"> ? false : true,
    NarrowApi extends SandboxManifestApi ? false : true,
    NarrowBootstrap extends Pick<SandboxManifestFeature, "seedManifest"> ? false : true,
  ] = [true, true, true, true, true];
  assert.deepEqual(rejected, [true, true, true, true, true]);
});

async function unexpected(): Promise<never> {
  throw new Error("TEST replacement must not receive original activation");
}

test("Manifest activation retains original port receivers and evaluates current authorization", async () => {
  const context = {
    tenantId: "TEST_tenant",
    projectId: "tenants/TEST_tenant/projects/TEST_project",
    principalId: "TEST_subject",
  };
  const manifest = {
    name: `${context.projectId}/contextManifests/one`,
    workspace: `${context.projectId}/workspaces/one`,
    agentProfileVersion: `${context.projectId}/agentProfileVersions/one`,
    runPolicySnapshot: `${context.projectId}/runPolicySnapshots/one`,
    instructionRef: "instructions:one",
    createdAt: "1",
  };
  for (const write of [false, true]) {
    const { promise: gate, resolve: release } = Promise.withResolvers<null>();
    const calls: string[] = [];
    const authorization = {
      allowed: true,
      async assertAuthorized() {
        assert.equal(this, authorization);
        if (!this.allowed) {
          throw new SandboxManifestError("PERMISSION_DENIED", "TEST authority denied");
        }
        calls.push("authorize");
        await gate;
      },
    };
    const store = {
      async read() {
        assert.equal(this, store);
        calls.push("read");
        return manifest;
      },
      async seed() {
        assert.equal(this, store);
        calls.push("seed");
      },
    };
    const dependencies = { authorization, store };
    const api = createManifestApi(dependencies);
    const register = createManifestRegistration(dependencies);
    const invoke = () => write ? register(context, manifest) : api.getManifest(context, { name: manifest.name });
    const held = invoke();
    dependencies.store = { read: unexpected, seed: unexpected };
    dependencies.authorization = { allowed: true, assertAuthorized: unexpected };
    store.read = unexpected;
    store.seed = unexpected;
    authorization.assertAuthorized = unexpected;
    release(null);
    await held;
    assert.deepEqual(calls, ["authorize", write ? "seed" : "read"]);
    authorization.allowed = false;
    await assert.rejects(invoke(), (error: unknown) =>
      error instanceof SandboxManifestError && error.code === "PERMISSION_DENIED");
    assert.deepEqual(calls, ["authorize", write ? "seed" : "read"]);
  }
});

// The only direct-pg path left is the Host-owned immutable owner-role DDL migration.
type ReleaseMode = "healthy" | "socket-error" | "release-throws";

function checkedOut(mode: ReleaseMode) {
  const releases: (boolean | undefined)[] = [];
  const sql: string[] = [];
  const client = new Client();
  Object.defineProperty(client, "query", {
    value: async (command: string) => {
      sql.push(command);
      return { rows: [], rowCount: 0 };
    },
  });
  Object.defineProperty(client, "release", {
    value: (discard?: boolean) => {
      releases.push(discard);
      assert.equal(client.listenerCount("error"), 1, "error guard must remain installed during release");
      if (mode === "socket-error") {
        client.emit("error", new Error("TEST socket error during release"));
      }
      if (mode === "release-throws") {
        throw new Error("TEST private release failure");
      }
    },
  });
  const pool = new Pool({ max: 1 });
  Object.defineProperty(pool, "connect", { value: async () => client });
  return { pool, client, releases, sql };
}

for (const mode of ["healthy", "socket-error", "release-throws"] as const) {
  test(`owner-role migration preserves release custody: ${mode}`, async () => {
    const fixture = checkedOut(mode);
    if (mode === "healthy") {
      await migrateSandboxManifest(fixture.pool);
      assert.deepEqual(fixture.releases, [false]);
      assert.equal(fixture.client.listenerCount("error"), 0);
      assert.ok(fixture.sql.includes("COMMIT"));
      return;
    }

    await assert.rejects(migrateSandboxManifest(fixture.pool), (error: unknown) =>
      error instanceof SandboxManifestError && error.code === "UNAVAILABLE");
    assert.deepEqual(fixture.releases, [false]);
    if (mode === "socket-error") {
      assert.equal(fixture.client.listenerCount("error"), 0, "ownership transferred before listener removal");
      assert.ok(fixture.sql.includes("COMMIT"), "the post-commit outcome remains uncertain");
    } else {
      assert.equal(fixture.client.listenerCount("error"), 1, "unproven ownership transfer retains guard");
      assert.doesNotThrow(() => {
        fixture.client.emit("error", new Error("TEST late socket failure"));
      });
    }
  });
}
