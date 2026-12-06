import type { WiringOracle } from "@get-modular/conformance";

// Independently handwritten expectations; never derived from an entry or plan.
export const batchWiring: WiringOracle = {
  providers: {
    "test-manifest/runtime-database": "test-batch/database",
    "test-manifest/migration-database": "test-batch/database",
    "test-manifest/authorization": "test-batch/database",
    "test-manifest/event-ids": "test-batch/event-ids",
    "test-manifest/feature": "test-manifest/feature/postgres",
    "test-manifest/registration": "test-manifest/registration/default",
    "test-manifest/registration-policy": ["test-batch/instruction", "test-batch/timestamp"],
  },
  roots: ["test-manifest/feature/postgres", "test-manifest/registration/default"],
  rows: [
    { consumer: "test-manifest/feature/postgres", slot: "ids", providers: ["test-batch/event-ids"] },
    { consumer: "test-manifest/registration/default", slot: "policies", providers: ["test-batch/instruction", "test-batch/timestamp"] },
  ],
};

export const requestWiring: WiringOracle = {
  providers: {
    "test-manifest/runtime-database": "test-request/connections",
    "test-manifest/migration-database": "test-request/connections",
    "test-manifest/authorization": "test-request/connections",
    "test-manifest/feature": "test-manifest/feature/postgres",
    "test-manifest/registration": "test-manifest/registration/default",
  },
  roots: ["test-manifest/feature/postgres", "test-manifest/registration/default"],
  rows: [
    { consumer: "test-manifest/feature/postgres", slot: "ids", providers: [] },
    { consumer: "test-manifest/registration/default", slot: "policies", providers: [] },
  ],
};
