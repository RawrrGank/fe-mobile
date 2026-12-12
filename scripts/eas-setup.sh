#!/usr/bin/env bash
# Setup sekali jalan: install EAS CLI, login, init project, konfigurasi OTA, build APK preview.
# Jalankan dari root project: bash scripts/eas-setup.sh
set -euo pipefail

cd "$(dirname "$0")/.."

npm i -g eas-cli
eas whoami >/dev/null 2>&1 || eas login
eas init                  # membuat projectId dan mengisinya ke app.json
eas update:configure      # menambah updates.url ke app.json
eas build -p android --profile preview
