#!/usr/bin/env bash
# Build APK dari origin/main terbaru, tanpa mengubah branch atau file di folder kerja.
# Pemakaian: bash scripts/eas-deploy.sh [staging|preview|production]   (default: staging)
set -euo pipefail

cd "$(dirname "$0")/.."
repo=$PWD

profile=${1:-staging}
case "$profile" in
  preview|staging|production) ;;
  *) printf 'Gunakan profile preview, staging, atau production.\n' >&2; exit 2 ;;
esac

git fetch origin main

tmp=$(mktemp -d)
build="$tmp/fe-mobile"
cleanup() {
  cd "$repo"
  git worktree remove --force "$build" 2>/dev/null || true
  rm -rf "$tmp"
}
trap cleanup EXIT

git worktree add --detach "$build" origin/main
cd "$build"
printf 'Build %s dari: %s\n' "$profile" "$(git log -1 --format='%h %s')"

npm ci
bash scripts/eas-build.sh "$profile"
