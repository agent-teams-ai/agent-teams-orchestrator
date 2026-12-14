import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import type { MikroORM } from "@mikro-orm/postgresql";
import type {
  ManifestRequestContext,
  SandboxManifest,
  SandboxManifestApi,
} from "../application/api.js";
import type { ManifestAuthorization } from "../application/ports/manifest-store.js";
import { createManifestRegistration } from "../application/register-sandbox-manifest.js";
import { createManifestApi } from "../application/create-manifest-api.js";
import { createMikroOrmManifestStore, sandboxManifestEntities } from "../adapters/outbound/persistence/mikro-orm-manifest-store.js";
import { migrateSandboxManifest } from "../adapters/outbound/persistence/migrations/postgres-migrator.js";

export { sandboxManifestEntities };

export interface SandboxManifestOptions {
  /** Host-owned MikroORM instance and PostgreSQL pool; the feature never closes it. */
  readonly orm: MikroORM;
  /** Host-owned elevated pool used only for the immutable owner-role DDL migration. */
  readonly migrationPool: Pool;
  readonly authorization: ManifestAuthorization;
  readonly nextId?: () => string;
}

export interface SandboxManifestFeature {
  readonly api: SandboxManifestApi;
  readonly migrate: () => Promise<void>;
  /** Host-only sandbox bootstrap: exact immutable registered references, never public mutation. */
  readonly seedManifest: (context: ManifestRequestContext, manifest: SandboxManifest) => Promise<void>;
}

export function createSandboxManifestFeature(
  options: SandboxManifestOptions,
): SandboxManifestFeature {
  // Select borrowed Host resources once for this activation; never own their lifetime.
  const { orm, migrationPool, authorization, nextId = randomUUID } = options;
  const store = createMikroOrmManifestStore(orm, nextId);
  return Object.freeze({
    api: Object.freeze(createManifestApi({ store, authorization })),
    migrate: () => migrateSandboxManifest(migrationPool),
    seedManifest: createManifestRegistration({ store, authorization }),
  });
}
