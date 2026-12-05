import assert from "node:assert/strict";
import test from "node:test";
import { createManifestApi } from "../../../dist/features/sandbox-manifest/application/create-manifest-api.js";
import { SandboxManifestError } from "../../../dist/features/sandbox-manifest/application/api.js";
import type {
  ManifestRequestContext,
  SandboxManifest,
  SandboxManifestApi,
} from "../../../dist/features/sandbox-manifest/application/api.js";
import type { ManifestAuthorization } from "../../../dist/features/sandbox-manifest/application/ports/manifest-store.js";

// OD-043 proposed contract probe, colocated with the real read API and its port.
// The candidate below is TEST code. It does not materialize a Host, installation,
// canonical head, durable attempt, grant owner, verified artifact, or public SPI.
type SummaryInput = Pick<
  SandboxManifest,
  "name" | "workspace" | "agentProfileVersion" | "runPolicySnapshot" | "roleKey" | "createdAt"
>;
type Summarize = (input: SummaryInput) => Promise<unknown>;

function createSummaryCandidate(dependencies: {
  readonly api: SandboxManifestApi;
  readonly authorization: ManifestAuthorization;
  readonly summarize: Summarize;
}) {
  const { api, authorization, summarize } = dependencies;
  return async (
    context: ManifestRequestContext,
    input: { readonly name: string },
    request: { readonly signal: AbortSignal },
  ): Promise<string> => {
    const originalContext = Object.freeze(structuredClone(context));
    const originalInput = Object.freeze(structuredClone(input));
    const originalSignal = request.signal;
    originalSignal.throwIfAborted();
    const manifest = await api.getManifest(originalContext, originalInput);
    originalSignal.throwIfAborted();
    if (manifest.name !== originalInput.name) {
      throw new TypeError("TEST summary requires the requested manifest");
    }
    const reduced: SummaryInput = Object.freeze({
      name: manifest.name,
      workspace: manifest.workspace,
      agentProfileVersion: manifest.agentProfileVersion,
      runPolicySnapshot: manifest.runPolicySnapshot,
      ...(manifest.roleKey === undefined ? {} : { roleKey: manifest.roleKey }),
      createdAt: manifest.createdAt,
    });
    if (Object.values(reduced).some((value) => typeof value !== "string" || !value.isWellFormed())) {
      throw new TypeError("TEST summary input must contain well-formed strings");
    }
    if (new TextEncoder().encode(JSON.stringify(reduced)).byteLength > 4096) {
      throw new RangeError("TEST summary input exceeds 4096 UTF-8 bytes");
    }
    const result = await summarize(reduced);
    if (typeof result !== "string" || !result.isWellFormed()) {
      throw new TypeError("TEST summary output must be a well-formed string");
    }
    if (new TextEncoder().encode(result).byteLength > 2048) {
      throw new RangeError("TEST summary output exceeds 2048 UTF-8 bytes");
    }
    await authorization.assertAuthorized(originalContext, "context.read", originalInput.name);
    originalSignal.throwIfAborted();
    return result;
  };
}

const scope: ManifestRequestContext = Object.freeze({
  tenantId: "TEST_tenant",
  projectId: "tenants/TEST_tenant/projects/TEST_project",
  principalId: "TEST_principal",
});
const facts: SandboxManifest = Object.freeze({
  name: "tenants/TEST_tenant/projects/TEST_project/contextManifests/TEST_manifest",
  workspace: "tenants/TEST_tenant/projects/TEST_project/workspaces/TEST_workspace",
  agentProfileVersion: "tenants/TEST_tenant/projects/TEST_project/agentProfileVersions/TEST_profile",
  runPolicySnapshot: "tenants/TEST_tenant/projects/TEST_project/runPolicySnapshots/TEST_policy",
  instructionRef: "TEST_private:instruction-content-reference",
  workSnapshotRef: "TEST_private:work-content-reference",
  roleKey: "TEST_role",
  createdAt: "1735689600000",
});

function readFixture(
  manifest: SandboxManifest = facts,
  authorize: (call: number) => Promise<void> = async () => {},
) {
  const authorizationCalls: {
    readonly context: ManifestRequestContext;
    readonly action: "context.read" | "context.seed";
    readonly resource: string;
  }[] = [];
  const reads: { readonly context: ManifestRequestContext; readonly name: string }[] = [];
  const authorization: ManifestAuthorization = {
    async assertAuthorized(context, action, resource) {
      authorizationCalls.push({ context: structuredClone(context), action, resource });
      await authorize(authorizationCalls.length);
    },
  };
  const api = createManifestApi({
    authorization,
    store: {
      async read(context, name) {
        reads.push({ context: structuredClone(context), name });
        return manifest;
      },
    },
  });
  return { api, authorization, authorizationCalls, reads };
}

await test("summary candidate: actual read projects six fields and preserves literal output", async () => {
  const fixture = readFixture();
  const before = structuredClone(facts);
  const summarize = createSummaryCandidate({
    ...fixture,
    async summarize(input) {
      assert.equal(Object.isFrozen(input), true);
      assert.deepEqual(input, {
        name: "tenants/TEST_tenant/projects/TEST_project/contextManifests/TEST_manifest",
        workspace: "tenants/TEST_tenant/projects/TEST_project/workspaces/TEST_workspace",
        agentProfileVersion: "tenants/TEST_tenant/projects/TEST_project/agentProfileVersions/TEST_profile",
        runPolicySnapshot: "tenants/TEST_tenant/projects/TEST_project/runPolicySnapshots/TEST_policy",
        roleKey: "TEST_role",
        createdAt: "1735689600000",
      });
      return "  <summary>🙂 & literal text</summary>\n";
    },
  });
  assert.equal(
    await summarize(scope, { name: facts.name }, { signal: new AbortController().signal }),
    "  <summary>🙂 & literal text</summary>\n",
  );
  assert.equal(fixture.reads.length, 1);
  assert.equal(fixture.authorizationCalls.length, 2);
  assert.deepEqual(facts, before);
});

await test("summary candidate: caller mutation during read and contribution cannot replace original authority", { timeout: 5000 }, async () => {
  const readEntered = Promise.withResolvers<null>();
  const readRelease = Promise.withResolvers<null>();
  const contributionEntered = Promise.withResolvers<null>();
  const contributionRelease = Promise.withResolvers<null>();
  const fixture = readFixture(facts, async (call) => {
    if (call === 1) {
      readEntered.resolve(null);
      await readRelease.promise;
    }
  });
  const context = { ...scope };
  const input = { name: facts.name };
  const originalRequest = new AbortController();
  const replacement = new AbortController();
  replacement.abort();
  const request = { signal: originalRequest.signal };
  const summarize = createSummaryCandidate({
    ...fixture,
    async summarize() {
      contributionEntered.resolve(null);
      await contributionRelease.promise;
      return "TEST original request result";
    },
  });
  const pending = summarize(context, input, request);
  await readEntered.promise;
  context.principalId = "TEST_other_principal";
  input.name = "tenants/TEST_tenant/projects/TEST_project/contextManifests/TEST_other";
  request.signal = replacement.signal;
  readRelease.resolve(null);
  await contributionEntered.promise;
  context.tenantId = "TEST_other_tenant";
  context.projectId = "tenants/TEST_other_tenant/projects/TEST_other_project";
  contributionRelease.resolve(null);
  assert.equal(await pending, "TEST original request result");
  assert.deepEqual(fixture.reads, [{ context: scope, name: facts.name }]);
  assert.deepEqual(fixture.authorizationCalls, [
    { context: scope, action: "context.read", resource: facts.name },
    { context: scope, action: "context.read", resource: facts.name },
  ]);
});

await test("summary candidate: absent optional role is omitted from the contribution input", async () => {
  const { roleKey, ...withoutRole } = facts;
  assert.equal(roleKey, "TEST_role");
  const fixture = readFixture(withoutRole);
  const summarize = createSummaryCandidate({
    ...fixture,
    async summarize(input) {
      assert.equal(Object.hasOwn(input, "roleKey"), false);
      assert.deepEqual(Object.keys(input), [
        "name", "workspace", "agentProfileVersion", "runPolicySnapshot", "createdAt",
      ]);
      return "TEST manifest without role";
    },
  });
  assert.equal(
    await summarize(scope, { name: facts.name }, { signal: new AbortController().signal }),
    "TEST manifest without role",
  );
});

await test("summary candidate: another manifest in the same project cannot answer this request", async () => {
  const fixture = readFixture({
    ...facts,
    name: "tenants/TEST_tenant/projects/TEST_project/contextManifests/TEST_other",
  });
  let contributions = 0;
  const summarize = createSummaryCandidate({
    ...fixture,
    async summarize() {
      contributions += 1;
      return "TEST unreachable";
    },
  });
  await assert.rejects(
    summarize(scope, { name: facts.name }, { signal: new AbortController().signal }),
    { name: "TypeError", message: "TEST summary requires the requested manifest" },
  );
  assert.equal(contributions, 0);
});

await test("summary candidate: reduced JSON accepts exactly 4096 bytes and refuses 4097 before contribution", async () => {
  for (const [roleLength, accepted] of [[3695, true], [3696, false]] as const) {
    const fixture = readFixture({ ...facts, roleKey: "x".repeat(roleLength) });
    let contributions = 0;
    const summarize = createSummaryCandidate({
      ...fixture,
      async summarize(input) {
        contributions += 1;
        assert.equal(new TextEncoder().encode(JSON.stringify(input)).byteLength, 4096);
        assert.equal(input.roleKey, "x".repeat(3695));
        return "TEST bounded input";
      },
    });
    const pending = summarize(scope, { name: facts.name }, { signal: new AbortController().signal });
    if (accepted) {
      assert.equal(await pending, "TEST bounded input");
      assert.equal(contributions, 1);
    } else {
      await assert.rejects(pending, { name: "RangeError", message: "TEST summary input exceeds 4096 UTF-8 bytes" });
      assert.equal(contributions, 0);
    }
  }
});

await test("summary candidate: output bound counts UTF-8 bytes and never truncates", async () => {
  const output = "🙂".repeat(512);
  const fixture = readFixture();
  const summarize = createSummaryCandidate({ ...fixture, summarize: async () => output });
  assert.equal(
    await summarize(scope, { name: facts.name }, { signal: new AbortController().signal }),
    output,
  );
  const oversized = createSummaryCandidate({ ...fixture, summarize: async () => "🙂".repeat(513) });
  await assert.rejects(
    oversized(scope, { name: facts.name }, { signal: new AbortController().signal }),
    { name: "RangeError", message: "TEST summary output exceeds 2048 UTF-8 bytes" },
  );
});

await test("summary candidate: malformed output refuses without final disclosure", async () => {
  for (const output of [undefined, null, 7, { text: "TEST text" }, ["TEST text"], "\ud800", "\udfff"]) {
    const fixture = readFixture();
    const summarize = createSummaryCandidate({ ...fixture, summarize: async () => output });
    await assert.rejects(
      summarize(scope, { name: facts.name }, { signal: new AbortController().signal }),
      { name: "TypeError", message: "TEST summary output must be a well-formed string" },
    );
    assert.equal(fixture.authorizationCalls.length, 1);
  }
});

await test("summary candidate: malformed source is refused by the actual manifest validator", async () => {
  const fixture = readFixture({ ...facts, roleKey: "TEST_\ud800" });
  let contributions = 0;
  const summarize = createSummaryCandidate({
    ...fixture,
    async summarize() {
      contributions += 1;
      return "TEST unreachable";
    },
  });
  await assert.rejects(
    summarize(scope, { name: facts.name }, { signal: new AbortController().signal }),
    (error: unknown) => error instanceof SandboxManifestError && error.code === "INVALID_ARGUMENT",
  );
  assert.equal(contributions, 0);
});

for (const code of ["PERMISSION_DENIED", "UNAVAILABLE"] as const) {
  await test(`summary candidate: ${code} after the read prevents output`, { timeout: 5000 }, async () => {
    const entered = Promise.withResolvers<null>();
    const release = Promise.withResolvers<null>();
    const refusal = new SandboxManifestError(code, "TEST current authority refuses");
    let refused = false;
    const fixture = readFixture(facts, async () => {
      if (refused) {
        throw refusal;
      }
    });
    const summarize = createSummaryCandidate({
      ...fixture,
      async summarize() {
        entered.resolve(null);
        await release.promise;
        return "TEST withheld result";
      },
    });
    const pending = summarize(scope, { name: facts.name }, { signal: new AbortController().signal });
    await entered.promise;
    refused = true;
    release.resolve(null);
    await assert.rejects(pending, (error: unknown) => error === refusal);
    assert.equal(fixture.authorizationCalls.length, 2);
  });
}

await test("summary candidate: aborting the original request during final authorization prevents output", { timeout: 5000 }, async () => {
  const entered = Promise.withResolvers<null>();
  const release = Promise.withResolvers<null>();
  const fixture = readFixture(facts, async (call) => {
    if (call === 2) {
      entered.resolve(null);
      await release.promise;
    }
  });
  const original = new AbortController();
  const replacement = new AbortController();
  const request = { signal: original.signal };
  const summarize = createSummaryCandidate({ ...fixture, summarize: async () => "TEST withheld result" });
  const pending = summarize(scope, { name: facts.name }, request);
  await entered.promise;
  request.signal = replacement.signal;
  original.abort();
  release.resolve(null);
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(replacement.signal.aborted, false);
});

for (const originalLive of [true, false]) {
  await test(`summary candidate: selected B preserves original A request affinity (A live: ${originalLive})`, { timeout: 5000 }, async () => {
    const entered = Promise.withResolvers<null>();
    const release = Promise.withResolvers<null>();
    const fixture = readFixture();
    const summarizeA = createSummaryCandidate({
      ...fixture,
      async summarize() {
        entered.resolve(null);
        await release.promise;
        return "TEST result from A";
      },
    });
    const summarizeB = createSummaryCandidate({ ...fixture, summarize: async () => "TEST result from B" });
    const requestA = new AbortController();
    const requestB = new AbortController();
    // This is only test-side handle selection, not canonical publication or CAS.
    let selected = summarizeA;
    const pendingA = selected(scope, { name: facts.name }, { signal: requestA.signal });
    await entered.promise;
    selected = summarizeB;
    if (!originalLive) {
      requestA.abort();
    }
    assert.equal(
      await selected(scope, { name: facts.name }, { signal: requestB.signal }),
      "TEST result from B",
    );
    release.resolve(null);
    if (originalLive) {
      assert.equal(await pendingA, "TEST result from A");
    } else {
      await assert.rejects(pendingA, { name: "AbortError" });
    }
    assert.equal(selected, summarizeB, "late A cannot replace the selected B handle");
    assert.equal(requestB.signal.aborted, false, "A cannot borrow or close B's request");
  });
}

await test("summary candidate: final-disclosure counterexample fails the independent no-output law", { timeout: 5000 }, async () => {
  async function observe(skipFinalAuthority: boolean): Promise<readonly string[]> {
    const entered = Promise.withResolvers<null>();
    const release = Promise.withResolvers<null>();
    let denied = false;
    const refusal = new SandboxManifestError("PERMISSION_DENIED", "TEST authority revoked after read");
    const fixture = readFixture(facts, async () => {
      if (denied) {
        throw refusal;
      }
    });
    const disclosures: string[] = [];
    const summarize = createSummaryCandidate({
      api: fixture.api,
      // Only the final fence changes; the actual API still uses the real test port.
      authorization: skipFinalAuthority ? { assertAuthorized: async () => {} } : fixture.authorization,
      async summarize() {
        entered.resolve(null);
        await release.promise;
        return "TEST result forbidden after revocation";
      },
    });
    const pending = summarize(scope, { name: facts.name }, { signal: new AbortController().signal });
    const observed = pending.then(
      (result) => {
        disclosures.push(result);
        return null;
      },
      (error: unknown) => {
        assert.equal(error, refusal);
        return null;
      },
    );
    await entered.promise;
    denied = true;
    release.resolve(null);
    await observed;
    assert.equal(fixture.reads.length, 1);
    return disclosures;
  }
  const baseline = await observe(false);
  assert.deepEqual(baseline, []);
  const counterexample = await observe(true);
  assert.deepEqual(counterexample, ["TEST result forbidden after revocation"]);
  assert.throws(() => { assert.deepEqual(counterexample, []); }, { name: "AssertionError" });
});
