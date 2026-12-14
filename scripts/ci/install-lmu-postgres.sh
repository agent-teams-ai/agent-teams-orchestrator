#!/usr/bin/env bash
# Disposable GitHub runner only; the selected LMU 0.5.0 native profile.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_OS:-}" = Linux
test "$(uname -m)" = x86_64
version=19.0-2.pgdg24.04+1
key="$(mktemp)"
fingerprint="$(mktemp)"
trap 'rm -f "$key" "$fingerprint"' EXIT
curl --fail --silent --show-error --location https://www.postgresql.org/media/keys/ACCC4CF8.asc -o "$key"
gpg --batch --with-colons --show-keys "$key" > "$fingerprint"
test "$(awk -F: '$1 == "pub" { count++ } END { print count }' "$fingerprint")" = 1
test "$(awk -F: '$1 == "fpr" { print $10; exit }' "$fingerprint")" = B97B0AFCAA1A47F044F244A07FCC7D46ACCC4CF8
sudo install -D -m 0644 "$key" /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc
sudo rm -f /etc/apt/sources.list.d/pgdg.list
printf '%s\n' 'Types: deb' 'URIs: https://apt.postgresql.org/pub/repos/apt' 'Suites: noble-pgdg' 'Architectures: amd64' 'Components: main' 'Signed-By: /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc' | sudo tee /etc/apt/sources.list.d/pgdg.sources
sudo install -d /etc/postgresql-common
printf '%s\n' 'create_main_cluster = false' | sudo tee /etc/postgresql-common/createcluster.conf
sudo apt-get update
sudo env DEBIAN_FRONTEND=noninteractive UCF_FORCE_CONFFOLD=1 apt-get -o Dpkg::Options::=--force-confold install --yes --no-install-recommends "postgresql-19=$version" "postgresql-client-19=$version" "libpq5=$version"
test "$(cat /etc/postgresql-common/createcluster.conf)" = 'create_main_cluster = false'
pg_lsclusters --no-header | awk '$1 == "19" && $2 == "main" { found = 1 } END { exit found }'
for package in postgresql-19 postgresql-client-19 libpq5; do
  test "$(dpkg-query -W -f='${Version}' "$package")" = "$version"
  dpkg-query -W -f='${Package}\t${Version}\n' "$package"
done
