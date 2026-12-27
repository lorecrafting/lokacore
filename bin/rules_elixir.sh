#!/bin/sh
# Holds the Elixir rules to the TypeScript ones: writes kernel/ts/src as Elixir (kernel/ts/elixir), and
# asks it every call recorded from the kernel's tests (bin/rules_replay.exs). Fails on the first
# difference in each recording, on JavaScript that has no Elixir, and when nothing was recorded.
#   bin/rules_elixir.sh [RECORD_DIR]   without one, records the named tests first:
#   TESTS="test/doors.test.ts" bin/rules_elixir.sh
# In CI each shard of the kernel job records its own tests (.github/workflows/ci.yml).
set -eu
cd "$(dirname "$0")/.."
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
record=${1-}
if [ -z "$record" ]; then
  record=$out/record
  (cd kernel/ts && LOKA_RECORD=$record node --import ./elixir/record.ts --test --test-reporter=dot ${TESTS:?names no test})
fi
node kernel/ts/elixir/main.ts "$out/gen"
mise exec -- mix run --no-start bin/rules_replay.exs "$out/gen" "$record"
