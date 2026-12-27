const { getSentryExpoConfig } = require("@sentry/react-native/metro");

// Menambahkan Debug ID ke bundle agar source map di Sentry cocok dengan build dan OTA.
module.exports = getSentryExpoConfig(__dirname, { includeWebReplay: false });
