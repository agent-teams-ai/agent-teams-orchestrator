import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import test from "node:test";
import { checkWiring } from "@get-modular/conformance";
import { liveSubscriptions } from "@get-modular/observation/testing";
import { createRequestHost } from "./request-host.ts";
import { context, durableEvents, manifest } from "./manifest-fixture.ts";
import { requestWiring } from "./manifest.wiring.ts";

await test("independently installed request Host preserves the same Manifest contract with its own driver and lifetime", async () => {
  const host = await createRequestHost();
  try {
    checkWiring(host.preparation.composition, [requestWiring], { declarations: host.declarations });
    const first = manifest("TEST_request_first");
    const second = { ...manifest("TEST_request_second"), createdAt: "-1" };
    assert.deepEqual(await host.accept({ id: "TEST-request-1", manifest: first }), { requestId: "TEST-request-1", result: "committed" });
    assert.deepEqual(await host.accept({ id: "TEST-request-2", manifest: first }), { requestId: "TEST-request-2", result: "committed" });
    assert.deepEqual(await host.accept({ id: "TEST-request-3", manifest: second }), { requestId: "TEST-request-3", result: "committed" });
    assert.deepEqual(await host.feature.api.getManifest(context, { name: first.name }), first);
    assert.deepEqual(await host.feature.api.getManifest(context, { name: second.name }), second);
    assert.equal((await durableEvents(host.cluster.owner)).length, 2);
    assert.equal(host.sessions.size, 0);
    assert.equal(host.reports.length, 0);
  } finally {
    assert.equal((await host.lifetime.control.close()).complete, true);
    assert.equal(liveSubscriptions(host.registration.selection), 0);
    assert.equal(host.cluster.owner.ended, true);
    assert.equal(host.cluster.runtime.ended, true);
    await assert.rejects(stat(host.cluster.root), { code: "ENOENT" });
  }
});
