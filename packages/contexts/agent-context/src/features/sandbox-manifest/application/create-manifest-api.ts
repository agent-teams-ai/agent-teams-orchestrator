import { SandboxManifestError } from "./api.js";
import type { SandboxManifestApi } from "./api.js";
import type { ManifestAuthorization, ManifestStore } from "./ports/manifest-store.js";
import { assertManifest, assertManifestResource } from "./manifest-validation.js";
export function createManifestApi(dependencies: {
  readonly store: Pick<ManifestStore, "read">;
  readonly authorization: ManifestAuthorization;
}): SandboxManifestApi {
  return {
    async getManifest(context, input, options) {
      // Capture the original signal separately: AbortSignal is not a plain
      // structured-clone record, and callers may mutate the options object.
      const signal = options?.signal;
      if (signal !== undefined && !(signal instanceof AbortSignal)) {
        throw new SandboxManifestError("INVALID_ARGUMENT", "Invalid Manifest cancellation signal");
      }
      const assertNotAborted = () => {
        if (signal !== undefined && signal.aborted) {
          throw new SandboxManifestError("UNAVAILABLE", "Manifest read was cancelled");
        }
      };
      context = structuredClone(context);
      input = structuredClone(input);
      assertManifestResource(context, input.name, "contextManifests");
      assertNotAborted();
      await dependencies.authorization.assertAuthorized(context, "context.read", input.name);
      assertNotAborted();
      const manifest =
        signal === undefined
          ? await dependencies.store.read(context, input.name)
          : await dependencies.store.read(context, input.name, { signal });
      assertNotAborted();
      if (!manifest) {
        throw new SandboxManifestError("NOT_FOUND", "Manifest is not registered");
      }
      assertManifest(context, manifest);
      assertNotAborted();
      return structuredClone(manifest);
    },
  };
}
