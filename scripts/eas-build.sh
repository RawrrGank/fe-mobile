#!/usr/bin/env bash
# Build APK preview baru (tanpa setup ulang). Dipakai saat ada perubahan native.
# Jalankan dari root project: bash scripts/eas-build.sh
set -euo pipefail

cd "$(dirname "$0")/.."

npx eas-cli@latest build -p android --profile preview
