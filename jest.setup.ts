// Modul native/navigasi dimock agar test logika (store, service, util) berjalan tanpa runtime Expo.
require("react-native-gesture-handler/jestSetup");

// ReanimatedSwipeable memuat Reanimated/Worklets yang butuh modul native. Di Jest cukup tiruan sederhana:
// konten dan panel aksi kanan selalu dirender, sehingga tombol aksinya bisa ditekan di test.
jest.mock("react-native-gesture-handler/ReanimatedSwipeable", () => {
  const React = require("react");
  const { View } = require("react-native");
  const Swipeable = React.forwardRef(({ children, renderRightActions }: { children: unknown; renderRightActions?: () => unknown }, ref: unknown) => {
    React.useImperativeHandle(ref, () => ({ close: jest.fn(), openRight: jest.fn(), openLeft: jest.fn(), reset: jest.fn() }));
    return React.createElement(View, null, children, renderRightActions?.());
  });
  return { __esModule: true, default: Swipeable, SwipeDirection: { LEFT: "left", RIGHT: "right" } };
});

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), dismissAll: jest.fn() },
  useFocusEffect: jest.fn(),
}));
jest.mock("expo-speech", () => ({ speak: jest.fn(), stop: jest.fn() }));
jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

// Bawaan test: perangkat tanpa biometrik, dan hash PIN dihitung sungguhan.
jest.mock("expo-local-authentication", () => ({
  SecurityLevel: { NONE: 0, SECRET: 1, BIOMETRIC_WEAK: 2, BIOMETRIC_STRONG: 3 },
  AuthenticationType: { FINGERPRINT: 1, FACIAL_RECOGNITION: 2, IRIS: 3 },
  getEnrolledLevelAsync: jest.fn(async () => 0),
  supportedAuthenticationTypesAsync: jest.fn(async () => []),
  authenticateAsync: jest.fn(async () => ({ success: false, error: "not_enrolled" })),
}));
jest.mock("expo-crypto", () => ({
  CryptoDigestAlgorithm: { SHA256: "SHA-256" },
  randomUUID: () => require("crypto").randomUUID(),
  digestStringAsync: async (_algorithm: string, value: string) => require("crypto").createHash("sha256").update(value).digest("hex"),
}));

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"));

jest.mock("@react-native-community/netinfo", () =>
  require("@react-native-community/netinfo/jest/netinfo-mock"));

// Test komponen merender banyak pohon sekaligus; beri ruang saat mesin sibuk.
jest.setTimeout(30000);
