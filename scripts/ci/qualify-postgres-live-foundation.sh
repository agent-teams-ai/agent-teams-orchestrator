#!/usr/bin/env bash
# The shell owns only this disposable socket-only PostgreSQL process. The
# finite Node consumer is bounded by the existing node-or-bun qualifier.
set -euo pipefail
test "$(uname -s)" = Linux
test "$(id -u)" -ne 0
bin="${LMU_POSTGRES_BIN:-/usr/lib/postgresql/19/bin}"
for tool in postgres psql initdb pg_ctl; do
  "$bin/$tool" --version
  "$bin/$tool" --version | grep -Eq '\(PostgreSQL\) 19\.0( |$)'
done
flock --version
for name in "${!PG@}"; do unset "$name"; done
export LC_ALL=C PGCONNECT_TIMEOUT=5 PGCLIENTENCODING=UTF8
root="$(mktemp -d /tmp/TEST-orch-lmu-pg.XXXXXX)"
data="$root/data"
socket="$root/socket"
attempted=0
cleanup() {
  local result=$?
  trap - EXIT
  set +e
  if [ "$result" -ne 0 ] && [ -f "$root/postgres.log" ]; then
    tail -n 50 "$root/postgres.log" >&2
  fi
  if [ "$attempted" = 1 ]; then
    "$bin/pg_ctl" status -D "$data"
    local status=$?
    if [ "$status" = 0 ]; then
      "$bin/pg_ctl" stop -D "$data" -m fast -w -t 30
      if [ $? -ne 0 ]; then
        echo "Private cluster cleanup failed; retained $root" >&2
        exit 1
      fi
    elif [ "$status" != 3 ]; then
      echo "Cannot determine private cluster custody; retained $root" >&2
      exit 1
    fi
  fi
  rm -rf -- "$root" || exit 1
  exit "$result"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
mkdir -m 0700 "$socket"
"$bin/initdb" -D "$data" -U lmu_owner --auth-local=trust --auth-host=reject --no-locale --encoding=UTF8
printf "\nlisten_addresses = ''\nunix_socket_directories = '%s'\nunix_socket_permissions = 0700\nfsync = on\nfull_page_writes = on\nsynchronous_commit = on\n" "$socket" >> "$data/postgresql.conf"
attempted=1
"$bin/pg_ctl" start -D "$data" -l "$root/postgres.log" -w -t 30
settings="$("$bin/psql" -X -w -h "$socket" -p 5432 -U lmu_owner -d postgres -At -v ON_ERROR_STOP=1 -c "SELECT current_setting('server_version_num'), current_setting('fsync'), current_setting('full_page_writes'), current_setting('synchronous_commit'), current_setting('listen_addresses')")"
test "$settings" = '190000|on|on|on|'
TEST_LIVE_POSTGRES_SOCKET="$socket" node scripts/architecture/qualify-live-foundation.ts --postgres
