import assert from "node:assert/strict";
import test from "node:test";
import { SandboxManifestError } from "../../../dist/features/sandbox-manifest/application/api.js";
import type { ManifestRequestContext, SandboxManifest } from "../../../dist/features/sandbox-manifest/application/api.js";
import { createManifestApi } from "../../../dist/features/sandbox-manifest/application/create-manifest-api.js";
import { createSummaryCandidate } from "./summary-candidate.ts";
import { createSummaryAuthorityCandidate } from "./summary-authority-candidate.ts";
import type {
  CandidateAllow, CandidateBinding, CandidateCurrent,
  CandidateEvidence, CandidateInvocation, CandidateRefusal,
} from "./summary-authority-candidate.ts";

// Controlled TEST observations only. No provider authentication, grant mutation,
// production activation, wire schema or numeric freshness policy is qualified.
const scope: ManifestRequestContext = Object.freeze({
  tenantId: "TEST_authority_tenant",
  projectId: "tenants/TEST_authority_tenant/projects/TEST_authority_project",
  principalId: "TEST_reader",
});
const manifest: SandboxManifest = Object.freeze({
  name: "tenants/TEST_authority_tenant/projects/TEST_authority_project/contextManifests/TEST_manifest",
  workspace: "tenants/TEST_authority_tenant/projects/TEST_authority_project/workspaces/TEST_workspace",
  agentProfileVersion: "tenants/TEST_authority_tenant/projects/TEST_authority_project/agentProfileVersions/TEST_profile",
  runPolicySnapshot: "tenants/TEST_authority_tenant/projects/TEST_authority_project/runPolicySnapshots/TEST_policy",
  instructionRef: "TEST_private_instruction",
  createdAt: "1735689600000",
});

function binding() {
  return {
    invocationId: "TEST_read_A", receiverId: "TEST_agent_context",
    targetId: "TEST_target", targetGeneration: 7n,
    authorityId: "TEST_configured_authority", authorityIncarnation: "TEST_authority_generation_3",
    principalKind: "human" as const, principalId: "TEST_reader", actorId: "TEST_reader",
    clientId: "TEST_client", tenantId: "TEST_authority_tenant",
    projectId: "tenants/TEST_authority_tenant/projects/TEST_authority_project",
    resource: "tenants/TEST_authority_tenant/projects/TEST_authority_project/contextManifests/TEST_manifest",
    action: "context.read" as const,
  };
}

function trusted() {
  return {
    binding: binding(), clockId: "TEST_clock", proofDeadline: 150n,
    invocationDeadline: 160n, maximumReadAge: 10n, clockUncertainty: 0n,
  };
}

function evidence(): CandidateEvidence {
  return {
    principalBindingRevision: 11n, membershipPeriodId: "TEST_membership_period_4",
    membershipRevision: 21n, grantId: "TEST_direct_read_grant", grantRevision: 31n,
    scopeBindingRevision: 41n, policyRevision: 51n, projectionModel: "TEST_model_6",
  };
}

function allow(request: CandidateBinding, tick = 100n): CandidateAllow {
  return {
    outcome: "allow", binding: structuredClone(request), source: evidence(), projection: evidence(),
    clockId: "TEST_clock", observedAt: tick, validUntil: 140n,
  };
}

function current(request: CandidateBinding, tick = 100n): CandidateCurrent {
  return {
    outcome: "current-allow", binding: structuredClone(request), evidence: evidence(),
    clockId: "TEST_clock", observedAt: tick, validUntil: 140n,
  };
}

type Decide = (request: CandidateBinding, call: number, tick: bigint) => Promise<CandidateAllow | CandidateRefusal>;
type Current = (request: CandidateBinding, call: number, tick: bigint) => Promise<CandidateCurrent | CandidateRefusal>;

function harness(options: {
  readonly trusted?: CandidateInvocation;
  readonly decide?: Decide;
  readonly current?: Current;
  readonly contribute?: () => Promise<string>;
} = {}) {
  let tick = 100n;
  let clockId = "TEST_clock";
  const decisions: CandidateBinding[] = [];
  const sourceReads: CandidateBinding[] = [];
  const reads: { readonly context: ManifestRequestContext; readonly name: string }[] = [];
  const inputs: unknown[] = [];
  const authorization = createSummaryAuthorityCandidate({
    trusted: options.trusted ?? trusted(),
    clock: () => ({ id: clockId, tick }),
    async decide(request) {
      assert.equal(Object.isFrozen(request), true);
      decisions.push(structuredClone(request));
      return options.decide === undefined ? allow(request, tick) : options.decide(request, decisions.length, tick);
    },
    async current(request) {
      sourceReads.push(structuredClone(request));
      return options.current === undefined ? current(request, tick) : options.current(request, sourceReads.length, tick);
    },
  });
  const api = createManifestApi({
    authorization,
    store: {
      async read(context, name) {
        reads.push({ context: structuredClone(context), name });
        return manifest;
      },
    },
  });
  const summarize = createSummaryCandidate({
    api, authorization,
    async summarize(input) {
      inputs.push(structuredClone(input));
      return options.contribute === undefined ? "TEST authorized summary" : options.contribute();
    },
  });
  return {
    authorization, decisions, sourceReads, reads, inputs,
    run(context = scope) {
      return summarize(context, { name: manifest.name }, { signal: new AbortController().signal });
    },
    setClock(value: bigint, id = "TEST_clock") { tick = value; clockId = id; },
  };
}

function denied(error: unknown): boolean {
  return error instanceof SandboxManifestError && error.code === "PERMISSION_DENIED";
}

function mismatchedBindings(): readonly CandidateBinding[] {
  const b = binding();
  return [
    { ...b, invocationId: "TEST_another_request" }, { ...b, receiverId: "TEST_another_receiver" },
    { ...b, targetId: "TEST_another_target" }, { ...b, targetGeneration: 8n },
    { ...b, authorityId: "TEST_other_owner" }, { ...b, authorityIncarnation: "TEST_restored_source" },
    { ...b, principalKind: "workload" }, { ...b, principalId: "TEST_other_subject" },
    { ...b, actorId: "TEST_other_actor" }, { ...b, clientId: "TEST_other_client" },
    { ...b, tenantId: "TEST_other_tenant" }, { ...b, projectId: "TEST_other_project" },
    { ...b, resource: "TEST_other_resource" }, { ...b, action: "context.seed" },
  ];
}

await test("summary authority: actual read and final disclosure use exact original binding", async () => {
  const fixture = harness();
  assert.equal(await fixture.run(), "TEST authorized summary");
  assert.equal(fixture.reads.length, 1);
  assert.equal(fixture.decisions.length, 2);
  assert.equal(fixture.sourceReads.length, 2);
  assert.deepEqual(fixture.decisions, [binding(), binding()]);
  assert.deepEqual(fixture.sourceReads, [binding(), binding()]);
  assert.deepEqual(fixture.inputs, [{
    name: "tenants/TEST_authority_tenant/projects/TEST_authority_project/contextManifests/TEST_manifest",
    workspace: "tenants/TEST_authority_tenant/projects/TEST_authority_project/workspaces/TEST_workspace",
    agentProfileVersion: "tenants/TEST_authority_tenant/projects/TEST_authority_project/agentProfileVersions/TEST_profile",
    runPolicySnapshot: "tenants/TEST_authority_tenant/projects/TEST_authority_project/runPolicySnapshots/TEST_policy",
    createdAt: "1735689600000",
  }]);
});

await test("summary authority: unsupported action and foreign call scope never reach the provider", async () => {
  const fixture = harness();
  await assert.rejects(fixture.authorization.assertAuthorized(scope, "context.seed", manifest.name), denied);
  for (const context of [
    { ...scope, principalId: "TEST_other" }, { ...scope, tenantId: "TEST_other" },
    { ...scope, projectId: "TEST_other" },
  ]) {
    await assert.rejects(fixture.authorization.assertAuthorized(context, "context.read", manifest.name), denied);
  }
  await assert.rejects(fixture.authorization.assertAuthorized(scope, "context.read", "TEST_other"), denied);
  assert.deepEqual(fixture.decisions, []);
  assert.deepEqual(fixture.reads, []);
  for (const candidate of [
    { ...binding(), principalKind: "workload" as const },
    { ...binding(), actorId: "TEST_delegated_actor" },
  ]) {
    const unsupported = harness({ trusted: { ...trusted(), binding: candidate } });
    await assert.rejects(unsupported.run(), denied);
    assert.deepEqual(unsupported.decisions, []);
  }
});

await test("summary authority: trusted capture survives caller mutation during an awaited decision", { timeout: 5000 }, async () => {
  const entered = Promise.withResolvers<null>();
  const release = Promise.withResolvers<null>();
  const invocation = trusted();
  const fixture = harness({
    trusted: invocation,
    async decide(request, call) {
      if (call === 1) { entered.resolve(null); await release.promise; }
      return allow(request);
    },
  });
  const pending = fixture.run();
  const observed = pending.then(
    (value) => ({ kind: "fulfilled", value }),
    (error: unknown) => ({ kind: "rejected", error }),
  );
  await entered.promise;
  invocation.binding.invocationId = "TEST_replacement";
  invocation.binding.targetId = "TEST_replacement_target";
  invocation.binding.targetGeneration = 99n;
  invocation.binding.authorityIncarnation = "TEST_replacement_authority";
  invocation.binding.principalId = "TEST_replacement_subject";
  invocation.binding.resource = "TEST_replacement_resource";
  invocation.proofDeadline = 1n;
  invocation.invocationDeadline = 1n;
  invocation.maximumReadAge = 0n;
  release.resolve(null);
  assert.deepEqual(await observed, { kind: "fulfilled", value: "TEST authorized summary" });
  assert.deepEqual(fixture.decisions, [binding(), binding()]);
  assert.deepEqual(fixture.sourceReads, [binding(), binding()]);
});

await test("summary authority: every decision and current-source binding component is exact", async () => {
  for (const replyBinding of mismatchedBindings()) {
    for (const phase of ["decision", "source"] as const) {
      const fixture = harness({
        decide: async (request) => ({ ...allow(request), binding: phase === "decision" ? replyBinding : request }),
        current: async (request) => ({ ...current(request), binding: phase === "source" ? replyBinding : request }),
      });
      await assert.rejects(fixture.run(), denied);
      assert.deepEqual(fixture.reads, []);
      assert.deepEqual(fixture.inputs, []);
    }
  }
});

await test("summary authority: projection and current source must preserve every owned evidence component", async () => {
  const e = evidence();
  const alternatives: readonly CandidateEvidence[] = [
    { ...e, principalBindingRevision: 12n }, { ...e, membershipPeriodId: "TEST_rehire_period" },
    { ...e, membershipRevision: 22n }, { ...e, grantId: "TEST_replacement_grant" },
    { ...e, grantRevision: 32n }, { ...e, scopeBindingRevision: 42n },
    { ...e, policyRevision: 52n }, { ...e, projectionModel: "TEST_other_model" },
  ];
  for (const changed of alternatives) {
    for (const phase of ["projection", "source"] as const) {
      const fixture = harness({
        decide: async (request) => ({ ...allow(request), projection: phase === "projection" ? changed : evidence() }),
        current: async (request) => ({ ...current(request), evidence: phase === "source" ? changed : evidence() }),
      });
      await assert.rejects(fixture.run(), denied);
      assert.deepEqual(fixture.reads, []);
    }
  }
});

await test("summary authority: all declared non-allow outcomes withhold content without fallback", async () => {
  const outcomes = [
    ["deny", "PERMISSION_DENIED"], ["insufficient-proof", "PERMISSION_DENIED"],
    ["stale", "PERMISSION_DENIED"], ["unsupported", "PERMISSION_DENIED"],
    ["indeterminate", "UNAVAILABLE"], ["unavailable", "UNAVAILABLE"],
  ] as const;
  for (const [outcome, expectedCode] of outcomes) {
    for (const phase of ["decision", "source"] as const) {
      const fixture = harness({
        decide: async (request, call) => phase === "decision" && call === 2 ? { outcome } : allow(request),
        current: async (request, call) => phase === "source" && call === 2 ? { outcome } : current(request),
      });
      await assert.rejects(fixture.run(), (error: unknown) =>
        error instanceof SandboxManifestError && error.code === expectedCode);
      assert.equal(fixture.reads.length, 1);
      assert.equal(fixture.decisions.length, 2);
      assert.equal(fixture.inputs.length, 1);
    }
  }
});

await test("summary authority: provider exceptions become unavailable without leaking diagnostics", async () => {
  for (const phase of ["decision", "source"] as const) {
    const failure = new Error("TEST private provider credential diagnostic");
    const fixture = harness({
      async decide(request) { if (phase === "decision") { throw failure; } return allow(request); },
      async current(request) { if (phase === "source") { throw failure; } return current(request); },
    });
    await assert.rejects(fixture.run(), {
      name: "SandboxManifestError", code: "UNAVAILABLE", message: "TEST summary authority refused",
    });
    assert.deepEqual(fixture.reads, []);
  }
});

await test("summary authority: a source revoke after the final graph decision prevents disclosure", { timeout: 5000 }, async () => {
  const entered = Promise.withResolvers<null>();
  const release = Promise.withResolvers<null>();
  let revoked = false;
  const fixture = harness({
    async decide(request, call) {
      const result = allow(request);
      if (call === 2) { entered.resolve(null); await release.promise; }
      return result;
    },
    current: async (request) => revoked ? { outcome: "deny" } : current(request),
  });
  const disclosures: string[] = [];
  const observed = fixture.run().then(
    (value) => { disclosures.push(value); return null; },
    (error: unknown) => { assert.equal(denied(error), true); return null; },
  );
  await entered.promise;
  revoked = true;
  release.resolve(null);
  await observed;
  assert.deepEqual(disclosures, []);
  assert.equal(fixture.reads.length, 1);
  assert.equal(fixture.sourceReads.length, 2);
});

await test("summary authority: provider mutation cannot replace a captured decision during source await", { timeout: 5000 }, async () => {
  const entered = Promise.withResolvers<null>();
  const release = Promise.withResolvers<null>();
  const previous = allow(binding());
  const replacement = { ...evidence(), grantRevision: 32n };
  const fixture = harness({
    decide: async () => previous,
    async current(request) {
      entered.resolve(null);
      await release.promise;
      return { ...current(request), evidence: replacement };
    },
  });
  const pending = assert.rejects(fixture.run(), denied);
  await entered.promise;
  Object.assign(previous.source, replacement);
  Object.assign(previous.projection, replacement);
  release.resolve(null);
  await pending;
  assert.deepEqual(fixture.reads, []);
});

await test("summary authority: exact observation time, expiry and clock bounds fail closed", async () => {
  const alternatives = [
    { observedAt: 99n }, { observedAt: 101n }, { validUntil: 100n },
    { validUntil: 99n }, { clockId: "TEST_other_clock" },
  ];
  for (const changed of alternatives) {
    for (const phase of ["decision", "source"] as const) {
      const fixture = harness({
        decide: async (request) => ({ ...allow(request), ...(phase === "decision" ? changed : {}) }),
        current: async (request) => ({ ...current(request), ...(phase === "source" ? changed : {}) }),
      });
      await assert.rejects(fixture.run(), denied);
      assert.deepEqual(fixture.reads, []);
    }
  }
});

await test("summary authority: original deadlines and observation age are rechecked after the final await", { timeout: 5000 }, async () => {
  const boundaryEntered = Promise.withResolvers<null>();
  const boundaryRelease = Promise.withResolvers<null>();
  const boundary = harness({
    async current(request, call) {
      if (call === 2) { boundaryEntered.resolve(null); await boundaryRelease.promise; }
      return current(request);
    },
  });
  const boundaryResult = boundary.run().then(
    (value) => ({ kind: "fulfilled", value }),
    (error: unknown) => ({ kind: "rejected", error }),
  );
  await boundaryEntered.promise;
  boundary.setClock(110n);
  boundaryRelease.resolve(null);
  assert.deepEqual(await boundaryResult, { kind: "fulfilled", value: "TEST authorized summary" });
  for (const parameter of ["proof", "invocation", "observation-age", "decision-expiry", "source-expiry", "clock-instance", "clock-backwards", "uncertainty"] as const) {
    const entered = Promise.withResolvers<null>();
    const release = Promise.withResolvers<null>();
    const invocation = trusted();
    if (parameter === "proof") { invocation.proofDeadline = 110n; }
    if (parameter === "invocation") { invocation.invocationDeadline = 110n; }
    if (parameter === "uncertainty") { invocation.clockUncertainty = 2n; }
    const fixture = harness({
      trusted: invocation,
      decide: async (request) => ({ ...allow(request), validUntil: parameter === "decision-expiry" ? 110n : 140n }),
      async current(request, call) {
        const result = { ...current(request), validUntil: parameter === "source-expiry" ? 110n : 140n };
        if (call === 2) { entered.resolve(null); await release.promise; }
        return result;
      },
    });
    const pending = assert.rejects(fixture.run(), denied);
    await entered.promise;
    // Caller mutation cannot extend the original finite proof or request deadline.
    invocation.proofDeadline = 999n;
    invocation.invocationDeadline = 999n;
    const tick = parameter === "clock-backwards" ? 99n : parameter === "uncertainty" ? 109n : parameter === "observation-age" ? 111n : 110n;
    fixture.setClock(tick, parameter === "clock-instance" ? "TEST_restarted_clock" : "TEST_clock");
    release.resolve(null);
    await pending;
    assert.equal(fixture.reads.length, 1);
  }
});

await test("summary authority: caller human and ordinary-session labels cannot replace a current grant", async () => {
  const fixture = harness({ current: async () => ({ outcome: "deny" }) });
  const caller = {
    ...scope, human: true, confirmed: true, acr: "TEST_mfa_label",
    identityProfile: "provider-session-control-v1",
  };
  await assert.rejects(fixture.run(caller), denied);
  assert.deepEqual(fixture.reads, []);
  // This exercises untrusted labels, not an Identity receipt or human-presence mechanism.
});

await test("summary authority: selecting B preserves still-authorized original A invocation", { timeout: 5000 }, async () => {
  const entered = Promise.withResolvers<null>();
  const release = Promise.withResolvers<null>();
  const a = harness({ async contribute() { entered.resolve(null); await release.promise; return "TEST result A"; } });
  const invocationB = trusted();
  invocationB.binding.invocationId = "TEST_read_B";
  const b = harness({ trusted: invocationB, contribute: async () => "TEST result B" });
  let selected = a;
  const pending = selected.run();
  const observed = pending.then(
    (value) => ({ kind: "fulfilled", value }),
    (error: unknown) => ({ kind: "rejected", error }),
  );
  await entered.promise;
  selected = b;
  assert.equal(await selected.run(), "TEST result B");
  release.resolve(null);
  assert.deepEqual(await observed, { kind: "fulfilled", value: "TEST result A" });
  assert.deepEqual(a.decisions.map((request) => request.invocationId), ["TEST_read_A", "TEST_read_A"]);
  assert.deepEqual(b.decisions.map((request) => request.invocationId), ["TEST_read_B", "TEST_read_B"]);
  assert.equal(selected, b);
  // Handle selection is TEST request affinity, not canonical head publication or owner fencing.
});

await test("summary authority: final disclosure rejects every foreign decision or source binding", async () => {
  for (const replyBinding of mismatchedBindings()) {
    for (const phase of ["decision", "source"] as const) {
      const fixture = harness({
        decide: async (request, call) => ({
          ...allow(request), binding: phase === "decision" && call === 2 ? replyBinding : request,
        }),
        current: async (request, call) => ({
          ...current(request), binding: phase === "source" && call === 2 ? replyBinding : request,
        }),
      });
      const disclosures: string[] = [];
      await fixture.run().then(
        (value) => { disclosures.push(value); return null; },
        (error: unknown) => { assert.equal(denied(error), true); return null; },
      );
      assert.deepEqual(disclosures, []);
      assert.equal(fixture.reads.length, 1);
      assert.equal(fixture.inputs.length, 1);
      assert.equal(fixture.decisions.length, 2);
      assert.equal(fixture.sourceReads.length, phase === "decision" ? 1 : 2);
      assert.deepEqual(fixture.decisions, [binding(), binding()]);
    }
  }
});
