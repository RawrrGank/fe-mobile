import * as Location from "expo-location";

import { getDeviceLocation, needsLocationExplanation } from "@/lib/device-location";

jest.mock("expo-location", () => ({
  Accuracy: { High: 4 },
  hasServicesEnabledAsync: jest.fn(),
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}));

const loc = Location as jest.Mocked<typeof Location>;

beforeEach(() => {
  jest.resetAllMocks();
  loc.hasServicesEnabledAsync.mockResolvedValue(true);
  loc.requestForegroundPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true } as never);
});

describe("getDeviceLocation", () => {
  it("layanan lokasi mati -> disabled, tanpa meminta izin", async () => {
    loc.hasServicesEnabledAsync.mockResolvedValue(false);
    await expect(getDeviceLocation()).resolves.toEqual({ failure: "disabled" });
    expect(loc.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it("izin ditolak: denied bila masih bisa ditanya ulang, blocked bila tidak", async () => {
    loc.requestForegroundPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true } as never);
    await expect(getDeviceLocation()).resolves.toEqual({ failure: "denied" });
    loc.requestForegroundPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: false } as never);
    await expect(getDeviceLocation()).resolves.toEqual({ failure: "blocked" });
    expect(loc.getCurrentPositionAsync).not.toHaveBeenCalled();
  });

  it("berhasil: mengembalikan lat/lng dan meminta akurasi tinggi tanpa cache", async () => {
    loc.getCurrentPositionAsync.mockResolvedValue({ coords: { latitude: -6.2, longitude: 106.8 } } as never);
    await expect(getDeviceLocation()).resolves.toEqual({ point: { lat: -6.2, lng: 106.8 } });
    expect(loc.getCurrentPositionAsync).toHaveBeenCalledWith({ accuracy: 4, timeInterval: 0, maximumAge: 0 });
  });

  it("error dari Location -> failed (tidak pernah melempar)", async () => {
    loc.getCurrentPositionAsync.mockRejectedValue(new Error("boom"));
    await expect(getDeviceLocation()).resolves.toEqual({ failure: "failed" });
    loc.hasServicesEnabledAsync.mockRejectedValue(new Error("x"));
    await expect(getDeviceLocation()).resolves.toEqual({ failure: "failed" });
  });

  it("tidak ada jawaban dalam 30 detik -> failed", async () => {
    jest.useFakeTimers();
    try {
      loc.getCurrentPositionAsync.mockReturnValue(new Promise(() => {}));
      const result = getDeviceLocation();
      await jest.advanceTimersByTimeAsync(30_000);
      await expect(result).resolves.toEqual({ failure: "failed" });
    } finally {
      jest.useRealTimers();
    }
  });
});

describe("needsLocationExplanation", () => {
  it.each([
    [{ granted: false, canAskAgain: true }, true],
    [{ granted: true, canAskAgain: true }, false],
    [{ granted: false, canAskAgain: false }, false],
  ])("status izin %o -> %s", async (permission, expected) => {
    loc.getForegroundPermissionsAsync.mockResolvedValue(permission as never);
    await expect(needsLocationExplanation()).resolves.toBe(expected);
  });
});
