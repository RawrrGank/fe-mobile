module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...config.extra,
    useMock: process.env.EXPO_PUBLIC_USE_MOCK !== "false",
    apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL,
  },
});
