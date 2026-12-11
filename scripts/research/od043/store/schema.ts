/** Disposable TEST database only. No migration is admitted for a production application. */
export const installationSchema = `
CREATE SCHEMA od043_extension_host;
CREATE TABLE od043_extension_host.installations (
  installation_id text PRIMARY KEY,
  tenant_id text NOT NULL,
  project_id text NOT NULL,
  target_id text NOT NULL,
  source_incarnation text NOT NULL,
  enabled boolean NOT NULL,
  removed boolean NOT NULL DEFAULT false,
  enablement_revision text NOT NULL,
  owner_id text NOT NULL,
  owner_epoch bigint NOT NULL CHECK (owner_epoch > 0),
  basis text NOT NULL,
  CHECK (NOT removed OR NOT enabled)
);
CREATE TABLE od043_extension_host.heads (
  installation_id text PRIMARY KEY REFERENCES od043_extension_host.installations,
  acquisition_id text NOT NULL,
  generation_id text NOT NULL,
  revision text NOT NULL,
  artifact_digest text NOT NULL,
  closure_id text NOT NULL,
  contract_id text NOT NULL,
  contract_revision text NOT NULL
);
CREATE TABLE od043_extension_host.publication_attempts (
  installation_id text NOT NULL REFERENCES od043_extension_host.installations,
  attempt_id text NOT NULL,
  command_binding text NOT NULL,
  original_request text NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('committed', 'rejected')),
  previous_generation_id text NOT NULL,
  previous_revision text NOT NULL,
  next_generation_id text,
  next_revision text,
  reason text,
  PRIMARY KEY (installation_id, attempt_id),
  CHECK ((outcome = 'committed' AND next_generation_id IS NOT NULL
    AND next_revision IS NOT NULL AND reason IS NULL)
    OR (outcome = 'rejected' AND next_generation_id IS NULL
    AND next_revision IS NULL AND reason IS NOT NULL))
);
CREATE TABLE od043_extension_host.acquisitions (
  installation_id text NOT NULL REFERENCES od043_extension_host.installations,
  acquisition_id text NOT NULL,
  generation_id text NOT NULL,
  artifact_digest text NOT NULL,
  closure_id text NOT NULL,
  contract_id text NOT NULL,
  contract_revision text NOT NULL,
  owner_id text NOT NULL,
  owner_epoch bigint NOT NULL,
  state text NOT NULL CHECK (state IN ('staged', 'prepared', 'cleanup-pending', 'released')),
  original_cleanup text,
  latest_cleanup text,
  recovered_head_revision text,
  PRIMARY KEY (installation_id, acquisition_id),
  -- This TEST profile allows one acquisition per generation and owner epoch.
  -- A new acquisition after release requires a fresh generation or owner epoch.
  UNIQUE (installation_id, generation_id, owner_epoch)
);
CREATE TABLE od043_extension_host.owner_claims (
  installation_id text NOT NULL REFERENCES od043_extension_host.installations,
  owner_id text NOT NULL,
  expected_owner_id text NOT NULL,
  expected_owner_epoch bigint NOT NULL,
  owner_epoch bigint NOT NULL,
  PRIMARY KEY (installation_id, owner_id)
);
ALTER TABLE od043_extension_host.heads ADD FOREIGN KEY (installation_id, acquisition_id)
  REFERENCES od043_extension_host.acquisitions (installation_id, acquisition_id);
`;
