#!/usr/bin/env bash
# Build APK preview baru (tanpa setup ulang). Dipakai saat ada perubahan native.
# Jalankan dari root project: bash scripts/eas-build.sh
set -euo pipefail

cd "$(dirname "$0")/.."

profile=${1:-preview}
case "$profile" in
  preview|staging|production) ;;
  *) printf 'Gunakan profile preview, staging, atau production.\n' >&2; exit 2 ;;
esac

# Gate sebelum build: kuota EAS tidak dipakai bila ada yang gagal (`set -e` menghentikan skrip).
npx --yes expo-doctor
npm run lint
npm run typecheck
npm test

npx eas-cli@latest build -p android --profile "$profile"
