#!/bin/sh
# Beads checkpoint in the main checkout (docs/HANDOFF.md, Session procedure): pull main and merge the
# database with its export (bin/lib/beads_sync.sh), refuse a machine path, commit the export and
# docs/HANDOFF.md, push.
#   bin/beads_checkpoint.sh ["commit subject"]
# Refuses before any change unless main is checked out and has no unpushed commit; other dirty or staged
# files, such as the owner's notes, are neither committed nor touched (loka-lzrm4). A refused pull or
# merge leaves main fast-forwarded. A rejected push undoes this run's commit (the files stay dirty): rerun.
set -u
die() { echo "beads_checkpoint: $*" >&2; exit 1; }
. "$(dirname "$0")/lib/beads_sync.sh"
subject=${1:-Beads: checkpoint} j=.beads/issues.jsonl
cd "$(git rev-parse --show-toplevel)" || exit 2
[ "$(git branch --show-current)" = main ] || die 'main is not checked out here'
git fetch -q origin main || die 'fetch failed'
[ -z "$(git rev-list origin/main..HEAD)" ] || die 'main has unpushed commits: push or drop them first'
beads_sync
before=$(git rev-parse HEAD)
git diff --quiet HEAD -- $j docs/HANDOFF.md || git commit -q -m "$subject" -- $j docs/HANDOFF.md || die 'commit failed'
git push -q origin main || { git reset -q --soft "$before"; git reset -q -- $j docs/HANDOFF.md; die 'push failed (see git above; usually main moved): this run'\''s commit is undone; rerun bin/beads_checkpoint.sh'; }
echo "beads_checkpoint: pushed $(git rev-parse --short HEAD)"
