#!/usr/bin/env bash
# Runs only after genuine C, on the unchanged physical consumer directory.
set -euo pipefail
if test "${ORCH_EXECUTION_MODE:-}" != physical; then
  printf 'physical-mode-required\n' >&2
  exit 64
fi
umask 022
test "$GITHUB_ACTIONS" = true
test "$GITHUB_REPOSITORY" = agent-teams-ai/agent-teams-orchestrator
test "$GITHUB_REPOSITORY_ID" = 1310245598
test "$(id -u)" -ne 0
test "$E2E_ROOT" = "$RUNNER_TEMP/orch-v6-managed-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
test "$E2E_EVIDENCE" = "$E2E_ROOT/evidence"
test "$E2E_CONSUMER" = "$GITHUB_WORKSPACE/consumer"
test "$E2E_CANDIDATE" = "$GITHUB_WORKSPACE/candidate"
test "$TEST_POSTGRES_BIN" = /usr/lib/postgresql/16/bin
test "$RUN_CONTEXT_OBSERVATION_PG" = 1
PREFLIGHT_TOKEN="$CENTRAL_READ_TOKEN"
export -n PREFLIGHT_TOKEN
unset NODE_OPTIONS NODE_PATH CENTRAL_READ_TOKEN GITHUB_TOKEN GH_TOKEN NODE_AUTH_TOKEN NPM_TOKEN
unset ACTIONS_RUNTIME_TOKEN ACTIONS_ID_TOKEN_REQUEST_TOKEN
export CONSUMER="$E2E_CONSUMER" TOOLING="$E2E_ROOT/controller"
export NODE24="$AGENT_TEAMS_DOCS_UPGRADE_NODE24_EXECUTABLE"
export NODE26="$AGENT_TEAMS_DOCS_UPGRADE_NODE26_EXECUTABLE"
export COREPACK="$AGENT_TEAMS_DOCS_UPGRADE_COREPACK_ENTRYPOINT"
test "$E2E_CONTROLLER" = "$(realpath "$TOOLING/node_modules/@agent-teams/docs-protocol-agent-teams/dist/cli.js")"
test "$COREPACK" = "$(realpath "$TOOLING/node_modules/corepack/dist/corepack.js")"
export COREPACK_ENABLE_NETWORK=0 COREPACK_DEFAULT_TO_LATEST=0 COREPACK_ENABLE_AUTO_PIN=0
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
export npm_config_userconfig="$E2E_ROOT/npmrc"
export npm_config_engine_strict=true npm_config_strict_peer_dependencies=true
export npm_config_verify_store_integrity=true npm_config_ignore_pnpmfile=true
export pnpm_config_engine_strict=true pnpm_config_strict_peer_dependencies=true
export pnpm_config_verify_store_integrity=true pnpm_config_ignore_pnpmfile=true
PREP="$GITHUB_WORKSPACE/harness/.github/preparation/orch-managed-v6-20261201"
test "$(realpath "$PREP")" = "$PREP"
"$NODE24" "$PREP/host-integration.ts" prepare
HOST_EVIDENCE="$E2E_EVIDENCE/host"
export HOST_EVIDENCE
run() {
  local label="$1"
  shift
  python3 - "$label" "$@" <<'PY'
import datetime,hashlib,json,os,pathlib,subprocess,sys
label=sys.argv[1]
assert label and all(c in 'abcdefghijklmnopqrstuvwxyz0123456789-' for c in label)
root=pathlib.Path(os.environ['HOST_EVIDENCE'])/'commands'
start=datetime.datetime.now(datetime.timezone.utc).isoformat()
print('HOST PHASE',label,'start',start,flush=True)
stdout=root/(label+'.stdout.json'); stderr=root/(label+'.stderr.log')
with stdout.open('xb') as out,stderr.open('xb') as err:
 result=subprocess.run(sys.argv[2:],stdout=out,stderr=err,check=False)
 out.flush();err.flush();os.fsync(out.fileno());os.fsync(err.fileno())
record=dict(label=label,argv=sys.argv[2:],cwd=os.getcwd(),startedAt=start,
 finishedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),exitCode=result.returncode,
 logExitCode=0,stdoutSha256=hashlib.sha256(stdout.read_bytes()).hexdigest(),
 stderrSha256=hashlib.sha256(stderr.read_bytes()).hexdigest())
with (root/(label+'.meta.json')).open('x') as stream:json.dump(record,stream,indent=2);stream.write('\n')
print('HOST PHASE',label,'exit',result.returncode,flush=True)
if result.returncode:
 print(stdout.read_text(errors='replace')[-12000:]);print(stderr.read_text(errors='replace')[-12000:],file=sys.stderr)
sys.exit(result.returncode if result.returncode>0 else 1 if result.returncode else 0)
PY
}
run controller-reverified "$NODE24" "$PREP/installed-runtime.ts"
# Dispose only this attempt's old install trees. Preserve root identity, tracked
# files, all C assets and every original proof. New Host install cannot execute TS6.
python3 - "$CONSUMER" <<'PY'
import os,pathlib,shutil,stat,sys
root=pathlib.Path(sys.argv[1]);assert root.resolve()==root
for parent,dirs,files in os.walk(root,topdown=True,followlinks=False):
 if pathlib.Path(parent)==root: dirs[:]=[d for d in dirs if d not in ['.git','.agent-teams-local']]
 if 'node_modules' in dirs:
  path=pathlib.Path(parent)/'node_modules';assert root in path.parent.resolve().parents or path.parent==root
  mode=path.lstat().st_mode
  if stat.S_ISLNK(mode):path.unlink()
  else:assert stat.S_ISDIR(mode);shutil.rmtree(path)
  dirs.remove('node_modules')
 for name in dirs:assert not (pathlib.Path(parent)/name).is_symlink()
PY
mkdir "$E2E_ROOT/host-bin"
cat > "$E2E_ROOT/host-bin/pnpm" <<'SHIM'
#!/usr/bin/env bash
set -euo pipefail
exec "$HOST_NODE" "$COREPACK" pnpm@11.20.0 "$@"
SHIM
chmod 0755 "$E2E_ROOT/host-bin/pnpm"
export PATH="$E2E_ROOT/host-bin:$PATH"
cd "$CONSUMER"
for tuple in node26:26.12.1 node24:24.22.3; do
  lane="${tuple%%:*}" version="${tuple#*:}"
  if test "$lane" = node26; then export HOST_NODE="$NODE26"; else export HOST_NODE="$NODE24"; fi
  test "$(realpath "$HOST_NODE")" = "$HOST_NODE"
  ln -sfn "$HOST_NODE" "$E2E_ROOT/host-bin/node"
  test "$(node -p 'process.versions.node')" = "$version"
  test "$(pnpm --version)" = 11.20.0
  run "$lane-peer-enforcement" bash scripts/ci/check-frozen-peer-enforcement.sh
  run "$lane-install" pnpm install --frozen-lockfile --config.engine-strict=true \
    --strict-peer-dependencies --ignore-pnpmfile --verify-store-integrity
  # Metadata and compiler ownership must pass before Foundation or parsers run.
  run "$lane-ownership" "$HOST_NODE" "$PREP/host-runtime.ts" ownership
  run "$lane-peers" pnpm peers check
  if test "$lane" = node26; then
    run node26-consumer-check "$HOST_NODE" "$E2E_CONTROLLER" check --consumer "$CONSUMER" --json
  fi
  run "$lane-full-check" pnpm check
  # Require the two real PG16 tests by identity and zero skips. This closes the
  # environment-dependent skip ambiguity in aggregate repository output.
  run "$lane-postgres" "$HOST_NODE" --test --test-reporter=tap --test-concurrency=1 \
    packages/contexts/agent-context/tests/features/sandbox-manifest/manifest-postgres.test.ts \
    packages/contexts/agent-context/tests/features/sandbox-manifest/postgres-disconnect.test.ts
  run "$lane-postgres-proof" "$HOST_NODE" "$PREP/host-runtime.ts" postgres-proof \
    "$HOST_EVIDENCE/commands/$lane-postgres.stdout.json"
  run "$lane-source-preserved" "$HOST_NODE" "$PREP/host-integration.ts" verify
done
CENTRAL_READ_TOKEN="$PREFLIGHT_TOKEN" run final-authority "$NODE24" "$PREP/preflight.ts" producer
"$NODE24" "$PREP/host-integration.ts" finish
printf 'E2E_HOST_EVIDENCE=%s\n' "$HOST_EVIDENCE" >> "$GITHUB_ENV"
