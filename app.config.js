const fs = require("node:fs");
const path = require("node:path");

const RELEASE_PROFILES = ["staging", "production"];
const CODE_SIGNING_CERTIFICATE = "./certs/certificate.pem";

/**
 * Mode demo tidak boleh aktif diam-diam. Bundle rilis (build EAS, `expo export`, dan `eas update`) wajib mengisi
 * EXPO_PUBLIC_USE_MOCK, dan staging/production wajib "false". Hanya server pengembangan yang boleh mengosongkannya.
 */
function resolveUseMock(profile) {
  const value = process.env.EXPO_PUBLIC_USE_MOCK;
  if (value && value !== "true" && value !== "false") {
    throw new Error(`EXPO_PUBLIC_USE_MOCK harus "true" atau "false", bukan "${value}".`);
  }
  if (RELEASE_PROFILES.includes(profile) && value !== "false") {
    throw new Error(`Build ${profile} dihentikan: EXPO_PUBLIC_USE_MOCK ${value ? `bernilai "${value}"` : "kosong"}. `
      + 'Isi "false" agar aplikasi tidak memakai data demo.');
  }
  if (!value && process.env.NODE_ENV === "production") {
    throw new Error('Bundle rilis dihentikan: EXPO_PUBLIC_USE_MOCK kosong. Isi "true" untuk demo atau "false" untuk API real.');
  }
  return value !== "false";
}

module.exports = ({ config }) => {
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON;
  // APP_ENV diisi eas.json dan scripts/eas-update.sh; EAS_BUILD_PROFILE diisi server build EAS.
  const profile = process.env.APP_ENV || process.env.EAS_BUILD_PROFILE;
  const useMock = resolveUseMock(profile);
  const signed = fs.existsSync(path.join(__dirname, CODE_SIGNING_CERTIFICATE));

  if (RELEASE_PROFILES.includes(profile)) {
    // Lewat stderr, karena stdout dibaca EAS CLI sebagai JSON.
    if (!process.env.EXPO_PUBLIC_SENTRY_DSN) console.warn(`[${profile}] EXPO_PUBLIC_SENTRY_DSN kosong: crash tidak dilaporkan.`);
    if (!signed) console.warn(`[${profile}] ${CODE_SIGNING_CERTIFICATE} tidak ada: update OTA tidak ditandatangani.`);
  }

  return {
    ...config,
    android: {
      ...config.android,
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
    updates: {
      ...config.updates,
      ...(signed ? {
        codeSigningCertificate: CODE_SIGNING_CERTIFICATE,
        codeSigningMetadata: { keyid: "main", alg: "rsa-v1_5-sha256" },
      } : {}),
    },
    plugins: [
      ...(config.plugins ?? []),
      ["@sentry/react-native", {
        ...(process.env.SENTRY_ORG ? { organization: process.env.SENTRY_ORG } : {}),
        ...(process.env.SENTRY_PROJECT ? { project: process.env.SENTRY_PROJECT } : {}),
        // Tanpa token, unggah source map akan menggagalkan build native.
        disableAutoUpload: !process.env.SENTRY_AUTH_TOKEN,
      }],
    ],
    extra: {
      ...config.extra,
      useMock,
      apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL,
      firebaseConfigured: !!googleServicesFile || process.env.EXPO_PUBLIC_ANDROID_PUSH_ENABLED === "true",
      pushRegistrationPath: process.env.EXPO_PUBLIC_PUSH_REGISTRATION_PATH,
    },
  };
};
