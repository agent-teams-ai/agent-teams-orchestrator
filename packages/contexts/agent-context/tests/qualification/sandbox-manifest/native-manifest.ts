import { declareModule, defineContract, type CapabilitiesOf } from "@get-modular/assembly";
import { required } from "@get-modular/core";
import { effectFor, implement, input } from "@get-modular/effect";
import { Context, Effect, Layer } from "effect";
import type { PoolClient } from "pg";
import type { SandboxManifest } from "@agent-teams/agent-context/api";
import { Manifest, MigrationDatabase, owner } from "./contracts.ts";
import { context } from "./manifest-fixture.ts";

export class ManifestSessionFailure extends Error {
  readonly _tag = "ManifestSessionFailure";
}
interface NativeSession {
  readonly read: (name: string) => Effect.Effect<SandboxManifest, ManifestSessionFailure>;
  readonly count: () => Effect.Effect<string, ManifestSessionFailure>;
}
const Session = defineContract<NativeSession>()({ id: "test-native/manifest-session", revision: 1 });
interface NativeMap extends CapabilitiesOf<typeof Manifest | typeof MigrationDatabase | typeof Session> {}
export class NativeRoots extends Context.Service<NativeRoots, {
  readonly reader: NativeSession;
  readonly counter: NativeSession;
}>()("test-native/roots") {}

export function nativeManifestProfile(options: {
  readonly events: string[];
  readonly ready: Effect.Effect<void, ManifestSessionFailure>;
  readonly finalize: Effect.Effect<void>;
}) {
  const borrowed = input<NativeMap>()(declareModule({
    moduleId: "test-native/borrowed", implementationId: "test-native/borrowed", owner,
    provides: [Manifest.provide(), MigrationDatabase.provide()], slots: [],
  }));
  const failure = (cause: unknown) => new ManifestSessionFailure("TEST Manifest session IO failed", { cause });
  const provider = implement<NativeMap>()(declareModule({
    moduleId: "test-native/session", implementationId: "test-native/session", owner,
    provides: [Session.provide()],
    slots: [Manifest.slot("manifest", required()), MigrationDatabase.slot("database", required())],
  }), ({ manifest, database }) => Effect.gen(function* () {
    class PrivateConnection extends Context.Service<PrivateConnection, PoolClient>()("test-native/private-connection") {}
    const privateLayer = Layer.effect(PrivateConnection, Effect.acquireRelease(
      Effect.tryPromise({
        try: async () => {
          const client = await database.connect();
          options.events.push("connection-acquired");
          return client;
        },
        catch: failure,
      }),
      (client) => Effect.sync(() => { client.release(); options.events.push("connection-released"); }),
    ));
    const client = Context.get(yield* Layer.build(privateLayer), PrivateConnection);
    const instance: NativeSession = {
      read: (name) => Effect.tryPromise({ try: () => manifest.api.getManifest(context, { name }), catch: failure }),
      count: () => Effect.tryPromise({
        try: async () => {
          const result = await client.query<{ count: string }>("SELECT count(*)::text AS count FROM agent_context.outbox");
          const row = result.rows[0];
          if (row === undefined) {
            throw new Error("TEST count query returned no row");
          }
          return row.count;
        },
        catch: failure,
      }),
    };
    return { instance, capabilities: { [Session.id]: instance } };
  }));
  const reader = implement<NativeMap>()(declareModule({
    moduleId: "test-native/reader", implementationId: "test-native/reader", owner,
    provides: [], slots: [Session.slot("session", required())],
  }), ({ session }) => Effect.gen(function* () {
    yield* Effect.acquireRelease(Effect.succeed(session), () => Effect.gen(function* () {
      yield* options.finalize;
      yield* Effect.orDie(session.count());
      options.events.push("reader-finalized");
    }));
    yield* options.ready;
    return { instance: session, capabilities: {} };
  }));
  const counter = implement<NativeMap>()(declareModule({
    moduleId: "test-native/counter", implementationId: "test-native/counter", owner,
    provides: [], slots: [Session.slot("session", required())],
  }), ({ session }) => Effect.succeed({ instance: session, capabilities: {} }));
  return effectFor<NativeMap>().prepare({
    profileId: "test-native/manifest", modules: [provider, reader, counter],
    roots: { reader, counter }, inputs: { borrowed },
  });
}
