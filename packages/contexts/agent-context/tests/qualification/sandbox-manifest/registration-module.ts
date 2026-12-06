import { declareModule, implement } from "@get-modular/assembly";
import { many, required } from "@get-modular/core";
import { createStore, type ListenerError } from "@get-modular/observation";
import { scoped, type ModuleContext } from "@get-modular/resources";
import { Manifest, Policy, RegistrationPort, owner, type ManifestSelection, type Registration, type RegistrationMap, type RegistrationPolicy } from "./contracts.ts";

export function registrationEntry(report: (error: ListenerError) => undefined) {
  return implement<RegistrationMap>()(declareModule({
    moduleId: "test-manifest/registration",
    implementationId: "test-manifest/registration/default",
    owner,
    provides: [RegistrationPort.provide()],
    slots: [Manifest.slot("manifest", required()), Policy.slot("policies", many({ min: 0, max: 4 }))],
  }), async ({ manifest, policies }, { resources }: ModuleContext) => {
    const store = createStore<ManifestSelection>({ name: undefined }, {
      name: "manifest-selection", resources, reportError: report,
    });
    const instance: Registration = {
      selection: store.readonly(),
      seed: async (context, value) => {
        for (const policy of policies) {
          if (policy.inspect(value) === "deny") {
            return "denied";
          }
        }
        await manifest.seedManifest(context, value);
        return "committed";
      },
      select: (name) => { store.set({ name }); },
    };
    return { instance, capabilities: { [RegistrationPort.id]: instance } };
  }, scoped);
}

export function policyEntry(id: string, policy: RegistrationPolicy) {
  return implement<RegistrationMap>()(declareModule({
    moduleId: id, implementationId: id, owner, provides: [Policy.provide()], slots: [],
  }), async () => ({ instance: policy, capabilities: { [Policy.id]: policy } }));
}
