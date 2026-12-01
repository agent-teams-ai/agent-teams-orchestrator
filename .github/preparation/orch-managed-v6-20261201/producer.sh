#!/usr/bin/env bash
# Neutral hosted source/input checks only. No physical consumer is selected.
set -euo pipefail
umask 022
test "${ORCH_EXECUTION_MODE:-}" = producer
test "$#" = 1
mode="$1"
case "$mode" in inputs|source) ;; *) exit 64 ;; esac
unset NODE_OPTIONS NODE_PATH GITHUB_TOKEN GH_TOKEN NODE_AUTH_TOKEN NPM_TOKEN
unset ACTIONS_RUNTIME_TOKEN ACTIONS_ID_TOKEN_REQUEST_TOKEN
PREP="$PRODUCER_CHECKOUT/.github/preparation/orch-managed-v6-20261201"
test "$(realpath "$PREP")" = "$PREP"
# Refuse consumer inputs, PG flags and non-null authority before allocating output.
node "$PREP/producer-check.ts" capture
run() {
  local label="$1"
  shift
  python3 - "$label" "$@" <<'PY'
import datetime,hashlib,json,os,pathlib,subprocess,sys
label=sys.argv[1]
assert label and all(c in 'abcdefghijklmnopqrstuvwxyz0123456789-' for c in label)
root=pathlib.Path(os.environ['PRODUCER_EVIDENCE'])/'commands'
started=datetime.datetime.now(datetime.timezone.utc).isoformat()
print('PRODUCER PHASE',label,'start',started,flush=True)
stdout=root/(label+'.stdout.json');stderr=root/(label+'.stderr.log')
with stdout.open('xb') as out,stderr.open('xb') as err:
 result=subprocess.run(sys.argv[2:],stdout=out,stderr=err,check=False)
 out.flush();err.flush();os.fsync(out.fileno());os.fsync(err.fileno())
record=dict(label=label,argv=sys.argv[2:],cwd=os.getcwd(),startedAt=started,
 finishedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),exitCode=result.returncode,
 stdoutSha256=hashlib.sha256(stdout.read_bytes()).hexdigest(),stderrSha256=hashlib.sha256(stderr.read_bytes()).hexdigest())
with (root/(label+'.meta.json')).open('x') as stream:json.dump(record,stream,indent=2);stream.write('\n')
print('PRODUCER PHASE',label,'exit',result.returncode,flush=True)
if result.returncode:
 print(stdout.read_text(errors='replace')[-16000:]);print(stderr.read_text(errors='replace')[-16000:],file=sys.stderr)
sys.exit(result.returncode if result.returncode>0 else 1 if result.returncode else 0)
PY
}
if test "$mode" = inputs; then
  test "$PRODUCER_LANE" = inputs
  run inspect node "$PREP/preflight.ts" inspect
  export NODE24="$PRODUCER_NODE24_EXECUTABLE" NODE26="$PRODUCER_NODE26_EXECUTABLE"
  export TOOLING="$RUNNER_TEMP/orch-v6-producer-controller-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
  mkdir "$TOOLING"
  cp "$PREP/inputs/controller-package.json" "$TOOLING/package.json"
  cp "$PREP/inputs/controller-package-lock.json" "$TOOLING/package-lock.json"
  cd "$TOOLING"
  run controller-install npm ci --ignore-scripts --no-audit --no-fund
  export COREPACK="$(realpath "$TOOLING/node_modules/corepack/dist/corepack.js")"
  run published-runtime "$NODE24" "$PREP/installed-runtime.ts"
  run harness-typecheck "$NODE24" "$TOOLING/node_modules/typescript/bin/tsc" \
    --project "$PREP/tsconfig.json" --typeRoots "$TOOLING/node_modules/@types" --pretty false
  run node24-contracts "$NODE24" --test --test-reporter=tap \
    "$PREP/preflight.test.ts" "$PREP/host-contract.test.ts" "$PREP/producer-check.test.ts"
  run node26-contracts "$NODE26" --test --test-reporter=tap \
    "$PREP/preflight.test.ts" "$PREP/host-contract.test.ts" "$PREP/producer-check.test.ts"
else
  case "$PRODUCER_LANE" in source-node26) test "$(node -p 'process.versions.node')" = 26.11.1 ;;
    source-node24) test "$(node -p 'process.versions.node')" = 24.21.0 ;; *) exit 64 ;; esac
  cd "$PRODUCER_CHECKOUT"
  test "$(pnpm --version)" = 11.18.0
  run peer-enforcement bash scripts/ci/check-frozen-peer-enforcement.sh
  run install pnpm install --frozen-lockfile --config.engine-strict=true \
    --strict-peer-dependencies --ignore-pnpmfile --verify-store-integrity
  run source-ownership node "$PREP/producer-source-runtime.ts"
  run peers pnpm peers check
  run project-discovery pnpm nx:projects
  run affected-discovery pnpm nx:affected -- --base=853c4820af50fd5a1e4b12713abf6def8c9d5d1d --head="$GITHUB_SHA"
  # Official Foundation 4.0.2 escalates this immutable workflow delta to the
  # full check:fast script. Retained JSON must prove exactly that execution.
  run changed-fast pnpm --silent run check:changed --base 853c4820af50fd5a1e4b12713abf6def8c9d5d1d --format json
  mapfile -t caller_sources < <(git ls-files '.github/preparation/orch-managed-v6-20261201/*.ts')
  test "${#caller_sources[@]}" -ge 8
  run caller-lint pnpm lint:fast:files "${caller_sources[@]}"
  run caller-type-aware pnpm lint:type-aware:files "${caller_sources[@]}"
  run caller-typecheck pnpm exec tsc --project "$PREP/tsconfig.json" --pretty false
  run caller-format pnpm exec oxfmt --config node_modules/stack-toolchain/presets/format.json --check \
    "${caller_sources[@]}" "$PREP/tsconfig.json" \
    .github/workflows/orchestrator-v6-producer-20261201.yml \
    .github/workflows/orchestrator-managed-v6-20261201.yml
fi
node "$PREP/producer-check.ts" finish
