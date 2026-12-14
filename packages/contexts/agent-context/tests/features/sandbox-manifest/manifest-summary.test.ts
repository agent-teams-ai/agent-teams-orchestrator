import assert from "node:assert/strict";
import test from "node:test";
import { SandboxManifestError } from "../../../dist/features/sandbox-manifest/application/api.js";
import type { ManifestRequestContext, SandboxManifest, SandboxManifestApi } from "../../../dist/features/sandbox-manifest/application/api.js";
import { createManifestApi } from "../../../dist/features/sandbox-manifest/application/create-manifest-api.js";
import { createManifestSummary } from "../../../dist/features/sandbox-manifest/application/create-manifest-summary.js";
import type { ManifestAuthorization } from "../../../dist/features/sandbox-manifest/application/ports/manifest-store.js";
import type { ManifestSummaryFormatter } from "../../../dist/features/sandbox-manifest/application/ports/manifest-summary.js";

const scope: ManifestRequestContext = Object.freeze({
  tenantId: "TEST_tenant",
  projectId: "tenants/TEST_tenant/projects/TEST_project",
  principalId: "TEST_workload_principal",
});
const facts: SandboxManifest = Object.freeze({
  name: `${scope.projectId}/contextManifests/TEST_manifest`,
  workspace: `${scope.projectId}/workspaces/TEST_workspace`,
  agentProfileVersion: `${scope.projectId}/agentProfileVersions/TEST_profile`,
  runPolicySnapshot: `${scope.projectId}/runPolicySnapshots/TEST_policy`,
  instructionRef: "TEST_private:instruction-reference",
  workSnapshotRef: "TEST_private:work-reference",
  roleKey: "TEST_role",
  createdAt: "1735689600000",
});

interface AuthorityCall {
  readonly context: ManifestRequestContext;
  readonly action: "context.read" | "context.seed";
  readonly resource: string;
}

function authority(check: (call: number) => Promise<void> = async () => {}) {
  const calls: AuthorityCall[] = [];
  const port: ManifestAuthorization = {
    async assertAuthorized(context, action, resource) {
      assert.equal(Object.isFrozen(context), true);
      calls.push({ context: structuredClone(context), action, resource });
      await check(calls.length);
    },
  };
  return { calls, port };
}

function manifestApi(source: SandboxManifest = facts) {
  const reads: { readonly context: ManifestRequestContext; readonly name: string }[] = [];
  const readAuthorizations: AuthorityCall[] = [];
  const api = createManifestApi({
    authorization: {
      async assertAuthorized(context, action, resource) {
        readAuthorizations.push({ context: structuredClone(context), action, resource });
      },
    },
    store: {
      async read(context, name) {
        reads.push({ context: structuredClone(context), name });
        return source;
      },
    },
  });
  return { api, reads, readAuthorizations };
}

function hasCode(code: SandboxManifestError["code"]) {
  return (error: unknown) => error instanceof SandboxManifestError && error.code === code;
}

function safeFailure(code: SandboxManifestError["code"], message: string, forbidden: readonly string[]) {
  return (error: unknown): boolean => {
    assert.ok(error instanceof SandboxManifestError);
    assert.equal(error.code, code);
    assert.equal(error.message, message);
    assert.equal(Object.hasOwn(error, "cause"), false);
    assert.equal(error.name, "SandboxManifestError");
    assert.deepEqual(Object.keys(error), ["code", "name"]);
    const diagnostic = String(error.stack) + JSON.stringify(error);
    for (const secret of forbidden) { assert.equal(diagnostic.includes(secret), false); }
    return true;
  };
}

test("manifest summary: actual canonical read discloses only six immutable fields and preserves literal text", async () => {
  const source = structuredClone(facts);
  const reader = manifestApi(source);
  const auth = authority();
  const original = new AbortController();
  const before = structuredClone(source);
  const summarize = createManifestSummary({
    manifests: reader.api,
    formatter: {
      async summarize(input, request) {
        assert.equal(Object.isFrozen(input), true);
        assert.equal(Object.isFrozen(request), true);
        assert.equal(request.signal, original.signal);
        assert.deepEqual(input, {
          name: facts.name, workspace: facts.workspace,
          agentProfileVersion: facts.agentProfileVersion, runPolicySnapshot: facts.runPolicySnapshot,
          roleKey: facts.roleKey, createdAt: facts.createdAt,
        });
        assert.equal("instructionRef" in input, false);
        assert.equal("workSnapshotRef" in input, false);
        assert.equal("authorization" in request, false);
        return "  <summary>🙂 & literal text</summary>\n";
      },
    },
  });
  assert.equal(await summarize(scope, { name: facts.name }, {
    signal: original.signal, authorization: auth.port,
  }), "  <summary>🙂 & literal text</summary>\n");
  assert.deepEqual(reader.reads, [{ context: scope, name: facts.name }]);
  assert.equal(reader.readAuthorizations.length, 1);
  assert.deepEqual(auth.calls, Array.from({ length: 2 }, () => ({ context: scope, action: "context.read", resource: facts.name })));
  assert.deepEqual(source, before, "summary must not modify the canonical source");
});

test("manifest summary: absent role remains absent", async () => {
  const { roleKey, ...source } = facts;
  assert.equal(roleKey, "TEST_role");
  const auth = authority();
  const summarize = createManifestSummary({
    manifests: manifestApi(source).api,
    formatter: { async summarize(input) {
      assert.equal(Object.hasOwn(input, "roleKey"), false);
      assert.deepEqual(Object.keys(input), ["name", "workspace", "agentProfileVersion", "runPolicySnapshot", "createdAt"]);
      return "Manifest without an optional role";
    } },
  });
  assert.equal(await summarize(scope, { name: facts.name }, {
    signal: new AbortController().signal, authorization: auth.port,
  }), "Manifest without an optional role");
});

test("manifest summary: captures original request, authority method and formatter before read suspension", { timeout: 5000 }, async () => {
  const entered = Promise.withResolvers<null>();
  const release = Promise.withResolvers<null>();
  const auth = authority();
  const context = { ...scope };
  const input = { name: facts.name };
  const original = new AbortController();
  const replacement = new AbortController();
  replacement.abort();
  const request = { signal: original.signal, authorization: auth.port };
  const reads: { readonly context: ManifestRequestContext; readonly name: string }[] = [];
  const manifests: SandboxManifestApi = {
    async getManifest(received, source) {
      reads.push({ context: received, name: source.name });
      entered.resolve(null);
      await release.promise;
      return facts;
    },
  };
  const formatter: ManifestSummaryFormatter = { summarize: async () => "Original selected formatter" };
  const summarize = createManifestSummary({ manifests, formatter });
  const pending = summarize(context, input, request);
  await entered.promise;
  context.principalId = "TEST_changed_principal";
  context.projectId = "tenants/TEST_changed/projects/TEST_changed";
  input.name = `${scope.projectId}/contextManifests/TEST_other`;
  request.signal = replacement.signal;
  request.authorization = { assertAuthorized: async () => { assert.fail("replacement authority must not run"); } };
  Object.defineProperty(auth.port, "assertAuthorized", { value: async () => { assert.fail("mutated authority method must not run"); } });
  Object.defineProperty(formatter, "summarize", { value: async () => { assert.fail("mutated formatter must not run"); } });
  release.resolve(null);
  assert.equal(await pending, "Original selected formatter");
  assert.deepEqual(reads, [{ context: scope, name: facts.name }]);
  assert.deepEqual(auth.calls, Array.from({ length: 2 }, () => ({ context: scope, action: "context.read", resource: facts.name })));
});

test("manifest summary: source snapshot cannot change during disclosure authorization", { timeout: 5000 }, async () => {
  const source = { ...facts };
  const entered = Promise.withResolvers<null>();
  const release = Promise.withResolvers<null>();
  const auth = authority(async call => {
    if (call === 1) { entered.resolve(null); await release.promise; }
  });
  const summarize = createManifestSummary({
    manifests: { getManifest: async () => source },
    formatter: { async summarize(input) {
      assert.equal(input.workspace, facts.workspace);
      assert.equal(input.roleKey, facts.roleKey);
      return "Original captured source";
    } },
  });
  const pending = summarize(scope, { name: facts.name }, { signal: new AbortController().signal, authorization: auth.port });
  await entered.promise;
  source.workspace = `${scope.projectId}/workspaces/TEST_replacement`;
  source.roleKey = "TEST_changed";
  release.resolve(null);
  assert.equal(await pending, "Original captured source");
});

for (const code of ["PERMISSION_DENIED", "UNAVAILABLE"] as const) {
  for (const refusedAt of [1, 2]) {
    test(`manifest summary: ${code} at disclosure ${refusedAt} withholds protected data`, async () => {
      const refusal = new SandboxManifestError(code, "TEST_private:authority-credential", {
        cause: { payload: facts.workspace },
      });
      Object.assign(refusal, { diagnostics: facts.name });
      const auth = authority(async call => { if (call === refusedAt) { throw refusal; } });
      let formatterCalls = 0;
      const summarize = createManifestSummary({
        manifests: manifestApi().api,
        formatter: { async summarize() { formatterCalls++; return "Withheld result"; } },
      });
      await assert.rejects(summarize(scope, { name: facts.name }, {
        signal: new AbortController().signal, authorization: auth.port,
      }), safeFailure(code, code === "PERMISSION_DENIED" ? "Manifest summary disclosure denied" :
        "Manifest summary authority could not be verified", ["TEST_private:authority-credential", facts.workspace, facts.name]));
      assert.equal(formatterCalls, refusedAt - 1);
      assert.equal(auth.calls.length, refusedAt);
    });
  }
}

test("manifest summary: unknown authority failure becomes unavailable before disclosure", async () => {
  const problem = new Error("TEST_private:authority-transport-credential", { cause: { payload: facts.workspace } });
  const auth = authority(async () => { throw problem; });
  const summarize = createManifestSummary({
    manifests: manifestApi().api,
    formatter: { async summarize() { assert.fail("unverified authority cannot disclose input"); } },
  });
  await assert.rejects(summarize(scope, { name: facts.name }, {
    signal: new AbortController().signal, authorization: auth.port,
  }), safeFailure("UNAVAILABLE", "Manifest summary authority could not be verified", [
    "TEST_private:authority-transport-credential", facts.workspace,
  ]));
});

test("manifest summary: source errors preserve only safe read categories without provider diagnostics", async () => {
  for (const code of ["INVALID_ARGUMENT", "PERMISSION_DENIED", "NOT_FOUND", "CONFLICT", "UNAVAILABLE"] as const) {
    const problem = new SandboxManifestError(code, "TEST_private:database-credential", { cause: { payload: facts } });
    Object.assign(problem, { diagnostics: facts.workspace });
    const auth = authority();
    const summarize = createManifestSummary({
      manifests: { async getManifest() { throw problem; } },
      formatter: { async summarize() { assert.fail("failed source cannot invoke formatter"); } },
    });
    await assert.rejects(summarize(scope, { name: facts.name }, {
      signal: new AbortController().signal, authorization: auth.port,
    }), safeFailure(code === "CONFLICT" ? "UNAVAILABLE" : code, "Manifest summary source could not be read", [
      "TEST_private:database-credential", facts.workspace,
    ]));
    assert.equal(auth.calls.length, 0);
  }
});

test("manifest summary: concurrent invocations keep distinct authority and cancellation", { timeout: 5000 }, async () => {
  const entered = Promise.withResolvers<null>();
  const release = Promise.withResolvers<null>();
  const a = new AbortController();
  const b = new AbortController();
  let revokedA = false;
  const authA = authority(async () => {
    if (revokedA) { throw new SandboxManifestError("PERMISSION_DENIED", "TEST A revoked"); }
  });
  const authB = authority();
  const summarize = createManifestSummary({
    manifests: manifestApi().api,
    formatter: { async summarize(_input, request) {
      if (request.signal === a.signal) { entered.resolve(null); await release.promise; return "A result"; }
      assert.equal(request.signal, b.signal);
      return "B result";
    } },
  });
  const pendingA = summarize(scope, { name: facts.name }, { signal: a.signal, authorization: authA.port });
  await entered.promise;
  const contextB = { ...scope, principalId: "TEST_other_workload" };
  assert.equal(await summarize(contextB, { name: facts.name }, { signal: b.signal, authorization: authB.port }), "B result");
  revokedA = true;
  release.resolve(null);
  await assert.rejects(pendingA, hasCode("PERMISSION_DENIED"));
  assert.equal(authA.calls.length, 2);
  assert.equal(authB.calls.length, 2);
  assert.ok(authA.calls.every(call => call.context.principalId === scope.principalId));
  assert.ok(authB.calls.every(call => call.context.principalId === contextB.principalId));
  assert.equal(b.signal.aborted, false);
});

test("manifest summary: exactly 4096 input bytes work and 4097 refuses without formatter disclosure", async () => {
  const reduced = {
    name: facts.name, workspace: facts.workspace,
    agentProfileVersion: facts.agentProfileVersion, runPolicySnapshot: facts.runPolicySnapshot,
    roleKey: "", createdAt: facts.createdAt,
  };
  const overhead = new TextEncoder().encode(JSON.stringify(reduced)).byteLength;
  for (const bytes of [4096, 4097]) {
    const source = { ...facts, roleKey: "x".repeat(bytes - overhead) };
    const auth = authority();
    let calls = 0;
    const summarize = createManifestSummary({
      manifests: manifestApi(source).api,
      formatter: { async summarize(input) {
        calls++;
        assert.equal(new TextEncoder().encode(JSON.stringify(input)).byteLength, 4096);
        assert.equal(input.roleKey, source.roleKey);
        return "Bounded manifest";
      } },
    });
    const pending = summarize(scope, { name: facts.name }, { signal: new AbortController().signal, authorization: auth.port });
    if (bytes === 4096) { assert.equal(await pending, "Bounded manifest"); assert.equal(calls, 1); }
    else { await assert.rejects(pending, hasCode("INVALID_ARGUMENT")); assert.equal(calls, 0); assert.equal(auth.calls.length, 0); }
  }
});

test("manifest summary: output counts UTF-8 bytes and refuses one byte over without truncation", async () => {
  for (const output of ["🙂".repeat(512), "🙂".repeat(512) + "x"]) {
    const auth = authority();
    const summarize = createManifestSummary({ manifests: manifestApi().api, formatter: { summarize: async () => output } });
    const pending = summarize(scope, { name: facts.name }, { signal: new AbortController().signal, authorization: auth.port });
    if (output.endsWith("x")) { await assert.rejects(pending, hasCode("UNAVAILABLE")); assert.equal(auth.calls.length, 1); }
    else { assert.equal(await pending, output); assert.equal(auth.calls.length, 2); }
  }
});

test("manifest summary: oversized raw strings refuse before a large UTF-8 allocation", async context => {
  const encode = TextEncoder.prototype.encode;
  let largeEncodes = 0;
  context.mock.method(TextEncoder.prototype, "encode", function (this: TextEncoder, input?: string) {
    if (input !== undefined && input.length > 65_536) {
      largeEncodes++;
      throw new Error("TEST oversized encoding reached allocation");
    }
    return encode.call(this, input);
  });
  const oversized = "x".repeat(131_072);
  for (const direction of ["input", "output"] as const) {
    const source = direction === "input" ? { ...facts, roleKey: oversized } : facts;
    const auth = authority();
    let formatterCalls = 0;
    const summarize = createManifestSummary({
      manifests: { getManifest: async () => source },
      formatter: { async summarize() { formatterCalls++; return oversized; } },
    });
    await assert.rejects(summarize(scope, { name: facts.name }, {
      signal: new AbortController().signal, authorization: auth.port,
    }), hasCode(direction === "input" ? "INVALID_ARGUMENT" : "UNAVAILABLE"));
    assert.equal(formatterCalls, direction === "input" ? 0 : 1);
    assert.equal(auth.calls.length, direction === "input" ? 0 : 1);
  }
  assert.equal(largeEncodes, 0);
});

test("manifest summary: malformed outputs never reach final disclosure", async () => {
  for (const output of [undefined, null, 7, { text: "not plain text" }, ["text"], "\ud800", "\udfff"]) {
    const auth = authority();
    const formatter: ManifestSummaryFormatter = { summarize: async () => "Valid typed author" };
    // Installed executable exports still require the actual runtime result check.
    Object.defineProperty(formatter, "summarize", { value: async () => output });
    const summarize = createManifestSummary({ manifests: manifestApi().api, formatter });
    await assert.rejects(summarize(scope, { name: facts.name }, {
      signal: new AbortController().signal, authorization: auth.port,
    }), hasCode("UNAVAILABLE"));
    assert.equal(auth.calls.length, 1);
  }
});

test("manifest summary: wrong or malformed source cannot supply plugin input", async () => {
  for (const field of ["name", "createdAt"] as const) {
    const source = { ...facts };
    if (field === "name") { source.name = `${scope.projectId}/contextManifests/TEST_other`; }
    else { source.createdAt = "\ud800"; }
    const auth = authority();
    const summarize = createManifestSummary({
      manifests: { getManifest: async () => source },
      formatter: { async summarize() { assert.fail("invalid source cannot be disclosed"); } },
    });
    await assert.rejects(summarize(scope, { name: facts.name }, {
      signal: new AbortController().signal, authorization: auth.port,
    }), hasCode("UNAVAILABLE"));
    assert.equal(auth.calls.length, 0);
  }
});

test("manifest summary: a pre-aborted request does no read or disclosure", async () => {
  const reader = manifestApi();
  const auth = authority();
  const original = new AbortController();
  original.abort();
  const summarize = createManifestSummary({
    manifests: reader.api,
    formatter: { async summarize() { assert.fail("cancelled request cannot call formatter"); } },
  });
  await assert.rejects(summarize(scope, { name: facts.name }, { signal: original.signal, authorization: auth.port }), { name: "AbortError" });
  assert.equal(reader.reads.length, 0);
  assert.equal(reader.readAuthorizations.length, 0);
  assert.equal(auth.calls.length, 0);
});

for (const suspendedAt of [1, 2]) {
  test(`manifest summary: aborting original signal at disclosure ${suspendedAt} prevents its data`, { timeout: 5000 }, async () => {
    const entered = Promise.withResolvers<null>();
    const release = Promise.withResolvers<null>();
    const auth = authority(async call => { if (call === suspendedAt) { entered.resolve(null); await release.promise; } });
    const original = new AbortController();
    const replacement = new AbortController();
    const request = { signal: original.signal, authorization: auth.port };
    let formatterCalls = 0;
    const summarize = createManifestSummary({
      manifests: manifestApi().api,
      formatter: { async summarize() { formatterCalls++; return "Withheld result"; } },
    });
    const pending = summarize(scope, { name: facts.name }, request);
    await entered.promise;
    request.signal = replacement.signal;
    original.abort();
    release.resolve(null);
    await assert.rejects(pending, { name: "AbortError" });
    assert.equal(formatterCalls, suspendedAt - 1);
    assert.equal(replacement.signal.aborted, false);
  });
}

for (const settledAt of [1, 2]) {
  test(`manifest summary: cancellation after settled disclosure ${settledAt} still fences its receiver`, async () => {
    const original = new AbortController();
    let authorizations = 0;
    let formatterCalls = 0;
    const authorization: ManifestAuthorization = {
      assertAuthorized() {
        authorizations++;
        if (authorizations === settledAt) {
          // The authority Promise completes before this abort reaches the
          // actual receiver. A helper's earlier signal check is insufficient.
          queueMicrotask(() => { queueMicrotask(() => { original.abort(); }); });
        }
        return Promise.resolve();
      },
    };
    const summarize = createManifestSummary({
      manifests: manifestApi().api,
      formatter: { async summarize() { formatterCalls++; return "Withheld result"; } },
    });
    await assert.rejects(summarize(scope, { name: facts.name }, {
      signal: original.signal, authorization,
    }), { name: "AbortError" });
    assert.equal(formatterCalls, settledAt - 1);
  });
}

test("manifest summary: failed formatter remains one failed invocation without replay or fallback", async () => {
  const problem = new Error("TEST_private:formatter-diagnostic", { cause: { payload: facts.workspace } });
  const auth = authority();
  let attempts = 0;
  const summarize = createManifestSummary({
    manifests: manifestApi().api,
    formatter: { async summarize() { attempts++; throw problem; } },
  });
  await assert.rejects(summarize(scope, { name: facts.name }, {
    signal: new AbortController().signal, authorization: auth.port,
  }), safeFailure("UNAVAILABLE", "Manifest summary formatter failed", ["TEST_private:formatter-diagnostic", facts.workspace]));
  assert.equal(attempts, 1);
  assert.equal(auth.calls.length, 1);
});

test("manifest summary: formatter failure after revocation cannot disclose protected input through an error", async () => {
  let revoked = false;
  const auth = authority(async () => {
    if (revoked) { throw new SandboxManifestError("PERMISSION_DENIED", "TEST revoked"); }
  });
  const summarize = createManifestSummary({
    manifests: manifestApi().api,
    formatter: { async summarize(input) {
      revoked = true;
      const problem = new Error(`TEST_private:formatter copied ${input.workspace}`, { cause: input });
      Object.assign(problem, { payload: input, authority: "TEST_private:credential" });
      throw problem;
    } },
  });
  await assert.rejects(summarize(scope, { name: facts.name }, {
    signal: new AbortController().signal, authorization: auth.port,
  }), safeFailure("UNAVAILABLE", "Manifest summary formatter failed", [
    "TEST_private:formatter", "TEST_private:credential", facts.workspace, facts.name,
  ]));
  assert.equal(auth.calls.length, 1, "a failed formatter exposes no output requiring a later disclosure decision");
});

test("manifest summary: original caller-owned abort reason is preserved", async () => {
  const original = new AbortController();
  const reason = Object.freeze({ caller: "TEST original cancellation", code: "TEST_STOP" });
  const auth = authority();
  const summarize = createManifestSummary({
    manifests: manifestApi().api,
    formatter: { async summarize() {
      original.abort(reason);
      throw new Error("TEST_private:formatter error after cancellation");
    } },
  });
  await assert.rejects(summarize(scope, { name: facts.name }, {
    signal: original.signal, authorization: auth.port,
  }), (error: unknown) => error === reason);
});
