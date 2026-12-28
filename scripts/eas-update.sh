#!/usr/bin/env bash
# Kirim update OTA dengan env yang sama seperti profile build di eas.json.
# `eas update` sendiri tidak membaca `env` di eas.json, jadi jangan memanggilnya langsung.
# Pemakaian: bash scripts/eas-update.sh <preview|staging|production> "pesan perubahan"
# EAS_UPDATE_PRIVATE_KEY_PATH: kunci penandatanganan, wajib setelah certs/certificate.pem ada.
set -euo pipefail

cd "$(dirname "$0")/.."

profile=${1:-}
message=${2:-}
case "$profile" in
  preview|staging|production) ;;
  *) printf 'Gunakan profile preview, staging, atau production.\n' >&2; exit 2 ;;
esac
[ -n "$message" ] || { printf 'Pesan update wajib diisi.\n' >&2; exit 2; }

read_profile() {
  node -e 'const p = require("./eas.json").build[process.argv[1]]; process.stdout.write(process.argv[2] === "env" ? Object.entries(p.env).map(([k, v]) => `${k}=${v}\n`).join("") : p[process.argv[2]])' "$profile" "$1"
}
while IFS='=' read -r key value; do
  export "$key=$value"
done < <(read_profile env)

args=(--channel "$(read_profile channel)" --environment "$(read_profile environment)" --message "$message" --non-interactive)
if [ -f certs/certificate.pem ]; then
  if [ ! -f "${EAS_UPDATE_PRIVATE_KEY_PATH:-}" ]; then
    printf 'certs/certificate.pem ada, tetapi EAS_UPDATE_PRIVATE_KEY_PATH tidak menunjuk ke berkas kunci. Update tidak dikirim.\n' >&2
    exit 1
  fi
  args+=(--private-key-path "$EAS_UPDATE_PRIVATE_KEY_PATH")
fi

if command -v eas >/dev/null; then eas update "${args[@]}"; else npx --yes eas-cli@latest update "${args[@]}"; fi

if [ -n "${SENTRY_AUTH_TOKEN:-}" ]; then
  # OTA sudah terbit; kegagalan di sini hanya membuat stack trace Sentry sulit dibaca.
  npx sentry-expo-upload-sourcemaps dist || printf 'Peringatan: source map gagal diunggah ke Sentry.\n' >&2
fi
