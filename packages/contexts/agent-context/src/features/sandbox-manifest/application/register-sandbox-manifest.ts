import type { ManifestRequestContext, SandboxManifest } from "./api.js";
import type { ManifestAuthorization, ManifestStore } from "./ports/manifest-store.js";
import { assertManifest } from "./manifest-validation.js";
/** Host-only bootstrap use case. Registered source references never become execution authority. */
export function createManifestRegistration(dependencies: {
  readonly store: Pick<ManifestStore, "seed">;
  readonly authorization: ManifestAuthorization;
}) {
  const { authorization, store } = dependencies;
  const assertAuthorized = authorization.assertAuthorized.bind(authorization);
  const seed = store.seed.bind(store);
  return async (context: ManifestRequestContext, manifest: SandboxManifest): Promise<void> => {
    context = structuredClone(context);
    manifest = structuredClone(manifest);
    assertManifest(context, manifest);
    await assertAuthorized(context, "context.seed", manifest.name);
    await seed(context, structuredClone(manifest));
  };
}
