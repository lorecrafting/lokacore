#!/bin/sh
# Mutant sweep: for each mutant save the file, apply it, run the tests, restore from the saved copy,
# record the result, print one table. Exits 1 if a line lacks file, old and new text, a mutant failed
# to apply, or a restore left a diff (the file, or any tracked file against the start of the sweep).
#   bin/mutate.sh <mutants-file> <full-test-command>
# Mutants file, one per line, TAB-separated: file, exact old text (must occur once), new text,
# optional narrow test command (the tests that import the mutated module). A mutant runs its narrow
# command first and the full command only if the narrow one stays green. Lines starting # are skipped.
# MUTATE_MINUTES (default 30) is the time budget: before each mutant, once the sweep has run that long,
# the mutant and every one after it print `TIMEBOX<TAB><file><TAB>not run` and the exit status is 3
# (results already in the table stand; the tree is restored as usual). Exit 3 is not a clean pass;
# an exit 1 failure takes precedence over it. MUTATE_MINUTES must be digits without a leading zero
# (sh reads 08 as bad octal); 0 is valid (every mutant TIMEBOX); unset or empty means 30; else exit 2.
# MUTATE_MUTANT_SECONDS (default 600) caps each test command (loka-vduxr.15: a hung mutant ran 3 hours at
# 100% CPU): past it the command's whole process group is killed and the mutant counts red, `red-... timeout`.
# The budget above is still checked between mutants only; one mutant now overruns it by at most this cap.
# Results: red-narrow, red-full, SURVIVED (all green; exit stays 0, the table is the report).
# MUTATE_REBUILD=<command> runs after each apply and again after each restore, for tests that read a
# derived file (loka-958g; e.g. bin/regen_hash_fixture.sh for a compiled fixture). A failed rebuild
# after the apply is red-rebuild (the compiler rejected the mutant); after the restore, RESTORE-FAIL.
set -u
[ $# -eq 2 ] && [ -f "$1" ] || { echo "usage: $0 <mutants-file> <full-test-command>" >&2; exit 2; }
list=$1 full=$2 rebuild=${MUTATE_REBUILD-}
case ${MUTATE_MINUTES:-30} in *[!0-9]*|0?*) echo "usage: MUTATE_MINUTES must be a whole number of minutes, got '$MUTATE_MINUTES'" >&2; exit 2 ;; esac
case ${MUTATE_MUTANT_SECONDS:-600} in *[!0-9]*|0*) echo "usage: MUTATE_MUTANT_SECONDS must be a positive whole number, got '$MUTATE_MUTANT_SECONDS'" >&2; exit 2 ;; esac
tmp=$(mktemp -d)
hung=
# perl: macOS has no timeout(1). The child leads its own process group so a kill takes its children too.
lim() {
  perl -e '$p = fork; if (!$p) { setpgrp(0, 0); exec "sh", "-c", $ARGV[1]; exit 127 }
    $SIG{INT} = $SIG{TERM} = sub { kill "KILL", -$p; exit 130 };
    $SIG{ALRM} = sub { kill "KILL", -$p; waitpid $p, 0; exit 124 }; alarm $ARGV[0]; waitpid $p, 0; exit($? ? ($? >> 8 || 1) : 0)' \
    "${MUTATE_MUTANT_SECONDS:-600}" "$1" > /dev/null 2>&1 < /dev/null
  r=$?; [ "$r" != 124 ] || hung=" timeout"; return $r
}
cur=
# The sweep edits files in place: bin/push_slice.sh and the pre-commit hook refuse while this pid holds
# the worktree's lock, so neither tests or commits a mutant (loka-pe2pb).
lock=$(git rev-parse --git-dir 2>/dev/null)/mutate.lock; [ "$lock" = /mutate.lock ] && lock=$tmp/mutate.lock
echo $$ > "$lock"
trap '[ -z "$cur" ] || { cp "$tmp/orig" "$cur"; [ -z "$rebuild" ] || sh -c "$rebuild" > /dev/null 2>&1 < /dev/null; }; rm -f "$lock"; rm -rf "$tmp"' EXIT
trap 'exit 130' INT TERM
rc=0 timeboxed=
t0=$(date +%s) budget=$((${MUTATE_MINUTES:-30} * 60))
tab=$(printf '\t')
# Outside a git work tree both snapshots are empty, so only the per-file cmp checks the restore.
start=$(git diff HEAD 2>/dev/null | cksum)
while IFS= read -r line; do
  case $line in ''|'#'*) continue ;; *"$tab"*"$tab"*) ;; *) echo "FAIL	$line	want file, old and new text"; rc=1; continue ;; esac
  # cut keeps empty fields (a deletion mutant has an empty new text); read with IFS=tab would merge them.
  file=$(printf '%s\n' "$line" | cut -f1) old=$(printf '%s\n' "$line" | cut -f2)
  new=$(printf '%s\n' "$line" | cut -f3) narrow=$(printf '%s\n' "$line" | cut -f4)
  if [ $(($(date +%s) - t0)) -ge "$budget" ]; then printf 'TIMEBOX\t%s\tnot run\n' "$file"; timeboxed=y; continue; fi
  cp "$file" "$tmp/orig" || { echo "FAIL	$file	not readable"; rc=1; continue; }
  cur=$file hung=
  if ! python3 -I -c 'import sys
f, o, n = sys.argv[1:]
s = open(f).read()
sys.exit(1) if s.count(o) != 1 else open(f, "w").write(s.replace(o, n))' "$file" "$old" "$new"; then
    res=APPLY-FAIL rc=1
  elif [ -n "$rebuild" ] && ! sh -c "$rebuild" > /dev/null 2>&1 < /dev/null; then res=red-rebuild
  elif [ -n "$narrow" ] && ! lim "$narrow"; then res=red-narrow$hung
  elif ! lim "$full"; then res=red-full$hung
  else res=SURVIVED
  fi
  cp "$tmp/orig" "$file"
  rebuilt=y; [ -z "$rebuild" ] || sh -c "$rebuild" > /dev/null 2>&1 < /dev/null || rebuilt=
  now=$(git diff HEAD 2>/dev/null | cksum)
  # A drifted tree is reported once, on the mutant that caused it.
  cmp -s "$tmp/orig" "$file" && [ "$now" = "$start" ] && [ -n "$rebuilt" ] || { res="$res RESTORE-FAIL"; rc=1; start=$now; }
  cur=
  printf '%s\t%s\t%s -> %s\n' "$res" "$file" "$old" "$new"
done < "$list"
[ "$rc" != 0 ] || [ -z "$timeboxed" ] || exit 3  # a failure (exit 1) wins over the timebox
exit $rc
