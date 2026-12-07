#!/usr/bin/env bash
# Runs the RLS test suite against a throwaway Postgres database.
# Requires psql and a reachable server; configure with standard PG* variables
# (CI uses a postgres service container; locally any Postgres 15+ works).
set -euo pipefail
cd "$(dirname "$0")/.."

DB="presence_rls_test"
export PGDATABASE=postgres
psql -v ON_ERROR_STOP=1 -q -c "drop database if exists $DB" -c "create database $DB"
export PGDATABASE=$DB

run() { psql -v ON_ERROR_STOP=1 -q -X -f "$1"; }

run tests/00_supabase_stub.sql
for f in migrations/*.sql; do run "$f"; done
run tests/10_fixtures.sql
out=$(mktemp)
for t in tests/[2-9]*_test.sql; do
  echo "# $t"
  if run "$t" >"$out" 2>&1; then
    sed -n 's/^.*NOTICE:  //p' "$out"
  else
    sed -e 's/^.*NOTICE:  //' "$out"
    echo "RLS tests FAILED in $t." >&2
    exit 1
  fi
done
echo "RLS tests passed."

