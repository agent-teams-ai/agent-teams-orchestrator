import type { SandboxManifest } from "@agent-teams/agent-context/api";
import type { SandboxManifestFeature } from "@agent-teams/agent-context/module";
import type { ReadonlyStore } from "@get-modular/observation";
import type { Resources } from "@get-modular/resources";
import type { ManifestSelection } from "./contracts.ts";
import { context } from "./manifest-fixture.ts";

type ManifestView = { readonly status: "empty" | "loading" }
  | { readonly status: "ready"; readonly manifest: SandboxManifest }
  | { readonly status: "failed"; readonly cause: unknown };

export function followManifest(selection: ReadonlyStore<ManifestSelection>, feature: SandboxManifestFeature, resources: Resources) {
  let current: ManifestView = { status: "empty" };
  const deliveredNames: (string | undefined)[] = [];
  const snapshot = selection.read(["name"]);
  selection.watch(snapshot, {
    resources, name: "manifest-view/selection",
    onChange: ({ values }) => { deliveredNames.push(values.name); },
  });
  selection.load(snapshot, {
    resources, name: "manifest-view/read",
    loader: async ({ values }) => values.name === undefined ? undefined : feature.api.getManifest(context, { name: values.name }),
    onLoading: () => { current = { status: "loading" }; },
    onResult: (value) => { current = value === undefined ? { status: "empty" } : { status: "ready", manifest: value }; },
    onError: (cause) => { current = { status: "failed", cause }; },
  });
  return { current: () => current, deliveredNames };
}
