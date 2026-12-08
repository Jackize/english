#!/usr/bin/env bash
# Push the current branch, upload .pr-shots/{before,after} to the `pr-assets`
# branch, and open a PR whose body ends with a Before | After table.
# If a PR for this branch already exists, the table is posted as a comment instead.
#
#   scripts/pr/open-pr.sh "<title>" <body-file> [base-branch]
set -euo pipefail

title=${1:?title required}
body_file=${2:?body file required}
base=${3:-main}
shots=.pr-shots
assets_branch=pr-assets

command -v gh >/dev/null || { echo "gh not installed: brew install gh && gh auth login" >&2; exit 1; }
branch=$(git branch --show-current)
[[ -n $branch && $branch != "$base" ]] || { echo "Create a feature branch first (on '$branch')" >&2; exit 1; }
[[ -d $shots/before && -d $shots/after ]] || { echo "Missing $shots/before or $shots/after" >&2; exit 1; }
[[ -z $(git status --porcelain --untracked-files=no) ]] || { echo "Commit your changes first" >&2; exit 1; }

repo=$(git remote get-url origin | sed -E 's#(git@github.com:|https://github.com/)##; s#\.git$##')
sha=$(git rev-parse --short HEAD)
dest="${branch//\//-}/$sha"

git push -u origin "$branch"

# --- upload screenshots to the orphan assets branch -----------------------
tmp=$(mktemp -d)
trap 'git worktree remove --force "$tmp" >/dev/null 2>&1 || true; rm -rf "$tmp"' EXIT
if git ls-remote --exit-code --heads origin "$assets_branch" >/dev/null; then
  git fetch -q origin "$assets_branch"
  git worktree add -q --detach "$tmp" "origin/$assets_branch"
else
  git worktree add -q --detach "$tmp" HEAD
  git -C "$tmp" checkout -q --orphan pr-assets-init
  git -C "$tmp" rm -rq --cached . && git -C "$tmp" clean -fdxq
fi
mkdir -p "$tmp/$dest"
cp -R "$shots/before" "$shots/after" "$tmp/$dest/"
git -C "$tmp" add "$dest"
git -C "$tmp" commit -qm "assets: $branch@$sha"
git -C "$tmp" push -q origin "HEAD:refs/heads/$assets_branch"
git worktree remove --force "$tmp"
git branch -D pr-assets-init >/dev/null 2>&1 || true

# --- build the screenshot table ------------------------------------------
url() { echo "https://github.com/$repo/blob/$assets_branch/$dest/$1?raw=true"; }
table=$(mktemp)
{
  echo
  echo "## Screenshots"
  echo
  echo "| | Before | After |"
  echo "|---|---|---|"
  for f in $( (ls "$shots/before"; ls "$shots/after") | sort -u); do
    b=$([[ -f $shots/before/$f ]] && echo "<img src=\"$(url before/$f)\" width=\"400\">" || echo "—")
    a=$([[ -f $shots/after/$f ]] && echo "<img src=\"$(url after/$f)\" width=\"400\">" || echo "—")
    echo "| \`${f%.png}\` | $b | $a |"
  done
} >"$table"

if gh pr view "$branch" --json url -q .url >/dev/null 2>&1; then
  gh pr comment "$branch" --body-file "$table"
  gh pr view "$branch" --json url -q .url
else
  cat "$body_file" "$table" >"$table.full"
  gh pr create --base "$base" --head "$branch" --title "$title" --body-file "$table.full"
fi
