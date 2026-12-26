#!/usr/bin/env bash
# What changed since the independent review at <sha> (/implement phase 7).
# Prints the branch's own commits, the hand-resolved hunks of every merge, and the commits any
# merge other than a base-branch merge brought in. Empty output means nothing changed. Exits non-zero
# when <sha> covers nothing (missing, or rebased away): then the whole PR is reviewed again. After a
# rebase (exit 3) it also prints a `git range-diff` of the reviewed commits against the rebased ones.
#
#   review-delta.sh <reviewed-sha> [base-ref, default origin/main]
set -euo pipefail

sha=${1:?usage: review-delta.sh <reviewed-sha> [base-ref]}
base=${2:-origin/main}

if ! git rev-parse --verify --quiet "$sha^{commit}" > /dev/null; then
  echo "review-delta: $sha is not in this repo; review the whole PR" >&2
  exit 2
fi
if ! git rev-parse --verify --quiet "$base^{commit}" > /dev/null; then
  echo "review-delta: no $base here; fetch it first" >&2
  exit 4
fi
if ! git merge-base --is-ancestor "$sha" HEAD; then
  # Still exit 3, so the skill treats the line as covering nothing. When the reviewed commit is
  # still here, print the reviewed commits beside the rebased ones, which is what a reviewer
  # reaches for by hand: a re-check may be scoped to it instead of the whole PR.
  old=$(git merge-base "$sha" "$base" || true)
  new=$(git merge-base HEAD "$base" || true)
  if [ -n "$old" ] && [ -n "$new" ]; then
    echo "review-delta: $sha is not an ancestor of HEAD (rebased or force-pushed). Stdout is" \
      "git range-diff $old..$sha $new..HEAD; scope a re-check to it, or review the whole PR" >&2
    git range-diff --no-color "$old..$sha" "$new..HEAD"
  else
    echo "review-delta: $sha is not an ancestor of HEAD (rebased or force-pushed); review the whole PR" >&2
  fi
  exit 3
fi

# The branch's own commits. --first-parent keeps the base branch's commits out of a merged branch.
git log --first-parent --no-merges -p --format='commit %H %s' "$sha..HEAD"

for m in $(git log --first-parent --merges --format=%H "$sha..HEAD"); do
  # What a person changed while merging: nothing for a clean merge, the resolved hunks otherwise.
  d=$(git show --remerge-diff --format= "$m")
  if [ -n "$d" ]; then
    git log -1 --format='merge %H %s' "$m"
    printf '%s\n' "$d"
  fi
  # A merge of anything but the base branch (a merging `git pull`, another branch) brings in commits
  # nobody reviewed, and --first-parent would hide them. --remerge-diff also shows the hand-resolved
  # hunks of any merge inside that branch, which plain -p leaves out.
  # Every parent after the first: an octopus merge brings in more than one branch.
  for p in $(git rev-parse "$m^@" | tail -n +2); do
    if ! git merge-base --is-ancestor "$p" "$base"; then
      git log -p --remerge-diff --format='commit %H %s (merged in)' "$m^1..$p"
    fi
  done
done
