#!/usr/bin/env bash
# Build APK preview baru (tanpa setup ulang). Dipakai saat ada perubahan native.
# Jalankan dari root project: bash scripts/eas-build.sh
set -euo pipefail

cd "$(dirname "$0")/.."

profile=${1:-preview}
case "$profile" in
  preview|staging) npx eas-cli@latest build -p android --profile "$profile" ;;
  *) printf 'Gunakan profile preview atau staging.\n' >&2; exit 2 ;;
esac
