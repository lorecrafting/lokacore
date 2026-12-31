#!/bin/sh
# Merge gate (docs/PM.md step 7, loka-fxeq): merge a reviewed PR only on the exact head that
# bin/wait_ci.sh passed (printing bin/ci_timing.sh on that head either way), then run bin/after_merge.sh with the same arguments. Run in the main checkout;
# with a ROADMAP subject, make the ROADMAP status edit first (after_merge commits it).
#   bin/merge_pr.sh <PR> <beads-id[,beads-id...] | -> [ROADMAP commit subject]
# A beads id of - closes nothing: part A of a stacked pair whose issue stays open (loka-etwuk).
# Refuses before merging when main is not checked out, a dirty tracked file is one the PR changes
# (other dirty files, such as the owner's notes, stay as they are: loka-kc1oj), a subject is given
# with ROADMAP unedited, the PR is not OPEN, wait_ci on its head is not green, or the
# local branch of the PR's name is on another commit.
set -u
GH=${GH:-gh}
die() { echo "merge_pr: $*" >&2; exit 1; }
[ $# -ge 2 ] && [ $# -le 3 ] || { echo "usage: $0 <PR> <beads-id[,beads-id...]> [ROADMAP commit subject]" >&2; exit 2; }
pr=$1 subject=${3-} here=$(dirname "$0")
[ "$(git branch --show-current)" = main ] || die 'main is not checked out here'
[ -z "$subject" ] || ! git diff --quiet -- docs/ROADMAP.md || die 'subject given but docs/ROADMAP.md is unchanged'
info=$($GH pr view "$pr" --json state,headRefOid,headRefName --jq '"\(.state) \(.headRefOid) \(.headRefName)"') || die "cannot read PR #$pr"
files=$($GH pr view "$pr" --json files --jq '.files[].path') || die "cannot read PR #$pr's files"
for f in $(git status --porcelain --untracked-files=no | cut -c4-); do
  [ "$f" = .beads/issues.jsonl ] || ! printf '%s\n' "$files" | grep -qxF -- "$f" || die "uncommitted $f, which PR #$pr changes: set it aside"
done
[ "${info%% *}" = OPEN ] || die "PR #$pr is ${info%% *}, not OPEN"
sha=${info#* } branch=${info##* }; sha=${sha%% *}
sh "$here/wait_ci.sh" "$sha"; ci=$?
sh "$here/ci_timing.sh" "$sha" # cancelled jobs and sim times, green or red (docs/PM.md step 7)
[ "$ci" -eq 0 ] || die "CI on $sha is not green: no merge"
# Read after the wait: fixes committed here but still being pushed would be left out (loka-c0xkx).
tip=$(git rev-parse -q --verify "refs/heads/$branch") && [ "$tip" != "$sha" ] && die "local $branch is at $tip, PR #$pr at $sha: push or pull first"
$GH pr merge "$pr" --merge --match-head-commit "$sha" || die "gh pr merge failed on $sha"
sh "$here/after_merge.sh" "$@" || die "merged; bookkeeping failed: rerun bin/after_merge.sh $*"
