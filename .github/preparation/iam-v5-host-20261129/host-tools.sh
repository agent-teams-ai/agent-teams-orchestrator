#!/usr/bin/env bash
# Source this bounded helper only inside the dedicated preparation workflow.
set -euo pipefail

: "${RUNNER_TEMP:?GitHub runner temporary directory required}"
: "${GITHUB_WORKSPACE:?GitHub workspace required}"
export IAM_ROOT="$RUNNER_TEMP/iam-orch-v5-host"
export IAM_EVIDENCE="$IAM_ROOT/evidence"
export IAM_CONTROLLER="$IAM_ROOT/controller"
export IAM_PREP="$GITHUB_WORKSPACE/harness/.github/preparation/iam-v5-host-20261129"
export IAM_FIXTURE="$IAM_ROOT/fixture"
export IAM_CENTRAL="$GITHUB_WORKSPACE/central"
export IAM_COREPACK="$IAM_CONTROLLER/node_modules/corepack/dist/corepack.js"
export IAM_NODE
IAM_NODE="$(readlink -f "$(command -v node)")"
export COREPACK_HOME="$IAM_ROOT/corepack"
export COREPACK_DEFAULT_TO_LATEST=0
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
export COREPACK_ENABLE_AUTO_PIN=0
export COREPACK_ENABLE_NETWORK=0
export npm_config_engine_strict=true
export npm_config_strict_peer_dependencies=true
export npm_config_verify_store_integrity=true
export npm_config_ignore_pnpmfile=true
export npm_config_store_dir="$IAM_ROOT/pnpm-store"
export npm_config_network_concurrency=2
export pnpm_config_engine_strict=true
export pnpm_config_strict_peer_dependencies=true
export pnpm_config_verify_store_integrity=true
export pnpm_config_ignore_pnpmfile=true
export pnpm_config_store_dir="$IAM_ROOT/pnpm-store"
export pnpm_config_network_concurrency=2
export PATH="$IAM_ROOT/bin:$PATH"
unset GITHUB_TOKEN GH_TOKEN NODE_AUTH_TOKEN NPM_TOKEN ACTIONS_RUNTIME_TOKEN ACTIONS_ID_TOKEN_REQUEST_TOKEN
mkdir -p "$IAM_EVIDENCE" "$IAM_ROOT/bin"

run_gate() {
  local name="$1"
  shift
  [[ "$name" =~ ^[a-z0-9-]+$ ]]
  test ! -e "$IAM_EVIDENCE/$name.status.json"
  jq -cn --args '$ARGS.positional' -- "$@" > "$IAM_EVIDENCE/$name.argv.json"
  local -a statuses
  set +e
  "$@" 2>&1 | tee "$IAM_EVIDENCE/$name.log"
  statuses=("${PIPESTATUS[@]}")
  set -e
  printf '{"commandExitCode":%s,"logExitCode":%s}\n' \
    "${statuses[0]}" "${statuses[1]}" > "$IAM_EVIDENCE/$name.status.json"
  if [[ "${statuses[0]}" != 0 ]]; then return "${statuses[0]}"; fi
  return "${statuses[1]}"
}

bootstrap_controller() {
  local mode="$1" expected_node="$2" actual_node node_hash
  [[ "$mode" == install || "$mode" == ci ]]
  actual_node="$("$IAM_NODE" -p 'process.versions.node')"
  test "$actual_node" = "$expected_node"
  test "$("$IAM_NODE" -p 'process.platform + "/" + process.arch')" = linux/x64
  node_hash="$(sha256sum "$IAM_NODE" | cut -d ' ' -f 1)"
  jq -n --arg version "$actual_node" --arg path "$IAM_NODE" --arg sha256 "$node_hash" \
    --arg npm "$(npm --version)" --arg head "$GITHUB_SHA" \
    '{nodeVersion:$version,nodeExecutable:$path,nodeSha256:$sha256,npmVersion:$npm,harnessCommit:$head,platform:"linux",arch:"x64",currentAuthoritySelected:false}' \
    > "$IAM_EVIDENCE/runtime.json"
  mkdir -p "$IAM_CONTROLLER"
  if [[ "$mode" == install ]]; then
    cp "$IAM_PREP/controller-package.json" "$IAM_CONTROLLER/package.json"
  else
    cmp "$IAM_PREP/controller-package.json" "$IAM_ROOT/transfer/package.json"
    cp "$IAM_ROOT/transfer/package.json" "$IAM_ROOT/transfer/package-lock.json" "$IAM_CONTROLLER/"
  fi
  run_gate controller-bootstrap npm "$mode" --prefix "$IAM_CONTROLLER" \
    --install-strategy=hoisted --ignore-scripts --strict-peer-deps --engine-strict --no-audit --no-fund \
    --registry=https://registry.npmjs.org
  cp "$IAM_CONTROLLER/package.json" "$IAM_EVIDENCE/controller-package.json"
  cp "$IAM_CONTROLLER/package-lock.json" "$IAM_EVIDENCE/controller-package-lock.json"
  for spec in \
    '@agent-teams/docs-protocol-agent-teams:0.9.0' \
    '@types/node:24.13.3' 'corepack:0.36.0' 'typescript:7.0.2' 'yaml:2.9.0'; do
    local package="${spec%:*}" version="${spec##*:}"
    jq -e --arg expected "$version" '.version == $expected' \
      "$IAM_CONTROLLER/node_modules/$package/package.json" > /dev/null
  done
  sha256sum \
    "$IAM_CONTROLLER/node_modules/typescript/bin/tsc" \
    "$IAM_CONTROLLER/node_modules/@typescript/typescript-linux-x64/lib/tsc" \
    "$IAM_COREPACK" > "$IAM_EVIDENCE/compiler-and-corepack.sha256"
  printf '%s  %s\n' \
    3655bc798f300951f2070fee411b337d626b0c3ae80c2d24c46ccac4595d4bf9 \
    "$IAM_COREPACK" | sha256sum --check --strict
  run_gate compiler-version "$IAM_NODE" "$IAM_CONTROLLER/node_modules/typescript/bin/tsc" --version
  test "$(cat "$IAM_EVIDENCE/compiler-version.log")" = 'Version 7.0.2'
  test ! -e "$IAM_PREP/node_modules"
  ln -s "$IAM_CONTROLLER/node_modules" "$IAM_PREP/node_modules"
  run_gate driver-typecheck "$IAM_NODE" "$IAM_CONTROLLER/node_modules/typescript/bin/tsc" \
    --project "$IAM_PREP/tsconfig.json" --noEmit --pretty false
  run_gate corepack-version "$IAM_NODE" "$IAM_COREPACK" --version
  test "$(cat "$IAM_EVIDENCE/corepack-version.log")" = 0.36.0
  run_gate pnpm-bootstrap env COREPACK_ENABLE_NETWORK=1 \
    "$IAM_NODE" "$IAM_COREPACK" pnpm@11.20.0 --version
  test "$(tail -n 1 "$IAM_EVIDENCE/pnpm-bootstrap.log")" = 11.20.0
  cat > "$IAM_ROOT/bin/pnpm" <<'SHIM'
#!/usr/bin/env bash
set -euo pipefail
exec "$IAM_NODE" "$IAM_COREPACK" pnpm@11.20.0 "$@"
SHIM
  chmod 0755 "$IAM_ROOT/bin/pnpm"
  run_gate pnpm-version pnpm --version
  test "$(cat "$IAM_EVIDENCE/pnpm-version.log")" = 11.20.0
  for setting in engine-strict strict-peer-dependencies verify-store-integrity ignore-pnpmfile store-dir; do
    run_gate "config-$setting" bash -eu -o pipefail -c \
      'pnpm config get "$1" > "$2.stdout" 2> "$2.stderr"' \
      _ "$setting" "$IAM_EVIDENCE/config-$setting"
  done
  for setting in engine-strict strict-peer-dependencies verify-store-integrity ignore-pnpmfile; do
    test "$(cat "$IAM_EVIDENCE/config-$setting.stdout")" = true
  done
  test "$(cat "$IAM_EVIDENCE/config-store-dir.stdout")" = "$IAM_ROOT/pnpm-store"
  cp "$IAM_PREP/input-manifest.json" "$IAM_EVIDENCE/input-manifest.json"
  sha256sum "$IAM_PREP/driver.ts" "$IAM_PREP/tsconfig.json" "$IAM_PREP/host-tools.sh" \
    > "$IAM_EVIDENCE/harness-files.sha256"
}

verify_installed() {
  local name="$1"
  run_gate "$name" "$IAM_NODE" "$IAM_PREP/driver.ts" verify \
    --fixture "$IAM_FIXTURE" --central "$IAM_CENTRAL" \
    --published "$IAM_CONTROLLER/node_modules" --inputs "$IAM_PREP/inputs" \
    --evidence "$IAM_EVIDENCE/$name.json" --phase installed
}

collect_diagnostics() {
  local file
  cp "$IAM_PREP/input-manifest.json" "$IAM_EVIDENCE/input-manifest.json"
  cp -R "$IAM_PREP/inputs" "$IAM_EVIDENCE/inputs"
  for file in fixture.json fixture.resolved.json; do
    if [[ -f "$IAM_ROOT/$file" ]]; then cp "$IAM_ROOT/$file" "$IAM_EVIDENCE/$file"; fi
  done
  for file in pnpm-lock.yaml package.json pnpm-workspace.yaml; do
    if [[ -f "$IAM_FIXTURE/$file" ]]; then cp "$IAM_FIXTURE/$file" "$IAM_EVIDENCE/candidate-$file"; fi
  done
}
