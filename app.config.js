module.exports = ({ config }) => {
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON;
  return {
    ...config,
    android: {
      ...config.android,
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
    extra: {
      ...config.extra,
      useMock: process.env.EXPO_PUBLIC_USE_MOCK !== "false",
      apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL,
      firebaseConfigured: !!googleServicesFile || process.env.EXPO_PUBLIC_ANDROID_PUSH_ENABLED === "true",
      pushRegistrationPath: process.env.EXPO_PUBLIC_PUSH_REGISTRATION_PATH,
    },
  };
};
