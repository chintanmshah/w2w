#!/usr/bin/env bash
# Builds the app and publishes dist/ as a new commit on the gh-pages branch.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

if [ -n "$(git status --porcelain)" ]; then
  echo "Commit or stash your changes first, so the deploy matches a commit." >&2
  exit 1
fi

npm run build

SHA=$(git rev-parse --short HEAD)
TMP=$(mktemp -d)
cleanup() {
  git worktree remove --force "$TMP" >/dev/null 2>&1 || true
  rm -rf "$TMP"
}
trap cleanup EXIT

git fetch origin gh-pages >/dev/null 2>&1 || true
if git show-ref --verify --quiet refs/remotes/origin/gh-pages; then
  git worktree add -q -B gh-pages "$TMP" origin/gh-pages
else
  git worktree add -q --detach "$TMP"
  git -C "$TMP" checkout -q --orphan gh-pages
fi

# Replace everything on the branch with the fresh build.
git -C "$TMP" rm -rqf --ignore-unmatch .
find "$TMP" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R dist/. "$TMP"/
touch "$TMP/.nojekyll" # serve files as-is, no Jekyll processing

git -C "$TMP" add -A
if git -C "$TMP" diff --cached --quiet; then
  echo "Nothing changed since the last deploy."
  exit 0
fi
git -C "$TMP" commit -q -m "Deploy $SHA"
git -C "$TMP" push origin gh-pages
echo "Deployed $SHA to gh-pages."
