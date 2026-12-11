import { defineContract, type CapabilitiesOf } from "@get-modular/assembly";
import type { ReadonlyStore } from "@get-modular/observation";
import type { ManifestAuthorization, ManifestRequestContext, SandboxManifest } from "@agent-teams/agent-context/api";
import type { SandboxManifestFeature } from "@agent-teams/agent-context/module";
import type { Pool } from "pg";
import type { MikroORM } from "@mikro-orm/postgresql";

export const owner = { authority: "orchestrator-test", path: ["agent-context", "sandbox-manifest"] };

export interface RegistrationPolicy {
  readonly name: string;
  readonly inspect: (manifest: SandboxManifest) => "allow" | "deny";
}
export interface ManifestSelection {
  readonly name: string | undefined;
}
export interface Registration {
  readonly selection: ReadonlyStore<ManifestSelection>;
  readonly seed: (context: ManifestRequestContext, manifest: SandboxManifest) => Promise<"committed" | "denied">;
  readonly select: (name: string) => void;
}

export const RuntimeDatabase = defineContract<MikroORM>()({ id: "test-manifest/runtime-database", revision: 1 });
export const MigrationDatabase = defineContract<Pool>()({ id: "test-manifest/migration-database", revision: 1 });
export const Authorization = defineContract<ManifestAuthorization>()({ id: "test-manifest/authorization", revision: 1 });
export const EventIds = defineContract<{ readonly next: () => string }>()({ id: "test-manifest/event-ids", revision: 1 });
export const Manifest = defineContract<SandboxManifestFeature>()({ id: "test-manifest/feature", revision: 1 });
export const Policy = defineContract<RegistrationPolicy>()({ id: "test-manifest/registration-policy", revision: 1 });
export const RegistrationPort = defineContract<Registration>()({ id: "test-manifest/registration", revision: 1 });

export interface DatabaseMap extends CapabilitiesOf<
  typeof RuntimeDatabase | typeof MigrationDatabase | typeof Authorization | typeof EventIds
> {}
export interface ManifestMap extends DatabaseMap, CapabilitiesOf<typeof Manifest> {}
export interface RegistrationMap extends CapabilitiesOf<typeof Manifest | typeof Policy | typeof RegistrationPort> {}
export interface HostMap extends ManifestMap, RegistrationMap {}
