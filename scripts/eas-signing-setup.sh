#!/usr/bin/env bash
# Buat kunci dan sertifikat penandatanganan OTA (sekali, atau saat rotasi kunci).
# Pemakaian: bash scripts/eas-signing-setup.sh <folder kunci di luar repo> "<nama organisasi>"
set -euo pipefail

cd "$(dirname "$0")/.."
keys=${1:-}
name=${2:-}
[ -n "$keys" ] && [ -n "$name" ] || { printf 'Pemakaian: bash scripts/eas-signing-setup.sh <folder kunci> "<nama organisasi>"\n' >&2; exit 2; }
[ ! -e certs/certificate.pem ] || { printf 'certs/certificate.pem sudah ada. Cadangkan lalu pindahkan dulu untuk rotasi kunci.\n' >&2; exit 1; }
[ ! -e "$keys" ] || { printf 'Folder kunci sudah ada. Pakai folder baru agar kunci lama tidak tertimpa.\n' >&2; exit 1; }

umask 077
mkdir -p "$keys"
keys=$(cd "$keys" && pwd -P)
case "$keys/" in
  "$(pwd -P)"/*) rmdir "$keys"; printf 'Simpan kunci di luar repo.\n' >&2; exit 1 ;;
esac

npx expo-updates codesigning:generate \
  --key-output-directory "$keys" \
  --certificate-output-directory certs \
  --certificate-validity-duration-years 10 \
  --certificate-common-name "$name"

printf '\nLangkah berikutnya:\n'
printf '1. Simpan %s/private-key.pem di password manager atau KMS, lalu isi secret GitHub EAS_UPDATE_PRIVATE_KEY.\n' "$keys"
printf '2. Commit certs/certificate.pem dan naikkan "version" di app.json.\n'
printf '3. Bangun dan bagikan APK baru. APK lama tidak memeriksa tanda tangan.\n'
