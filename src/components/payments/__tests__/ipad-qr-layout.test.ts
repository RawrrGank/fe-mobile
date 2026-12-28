import { renderHook } from "@testing-library/react-native";
import { Platform } from "react-native";

type Layout = typeof import("../ipad-qr-layout");

// isIPad dihitung saat modul dimuat, jadi platform diatur sebelum require.
function load(os: "ios" | "android", isPad: boolean, width = 820, height = 1180): Layout {
  jest.resetModules();
  const rn = require("react-native");
  rn.Platform.OS = os;
  Object.defineProperty(rn.Platform, "isPad", { value: isPad, configurable: true });
  jest.spyOn(rn, "useWindowDimensions").mockReturnValue({ width, height, scale: 2, fontScale: 1 });
  return require("../ipad-qr-layout");
}

describe("ipad-qr-layout", () => {
  const original = Platform.OS;
  afterEach(() => {
    jest.restoreAllMocks();
    Platform.OS = original;
  });

  it("bukan iPad: tidak ada kolom dan tidak ada frame", async () => {
    const layout = load("android", false);
    expect(layout.iPadQrColumn).toBeUndefined();
    const { result } = await renderHook(() => layout.useIPadQrFrame(400, 32));
    expect(result.current).toBeUndefined();
  });

  it("iPad: kolom dibatasi 520", () => {
    const layout = load("ios", true);
    expect(layout.iPadQrColumn).toMatchObject({ maxWidth: 520, alignSelf: "center" });
  });

  it("iPad: ukuran = min(maxSize, lebar - padding, tinggi * fraksi)", async () => {
    const layout = load("ios", true, 820, 1180);
    const a = await renderHook(() => layout.useIPadQrFrame(400, 32));
    expect(a.result.current).toEqual({ width: 400, height: 400 });
    const b = await renderHook(() => layout.useIPadQrFrame(900, 32));
    expect(b.result.current).toEqual({ width: 590, height: 590 }); // 1180 * 0.5
    const c = await renderHook(() => layout.useIPadQrFrame(900, 32, 0.9));
    expect(c.result.current).toEqual({ width: 788, height: 788 }); // 820 - 32
  });

  it("iPad: ukuran tidak pernah negatif", async () => {
    const layout = load("ios", true, 20, 1180);
    const { result } = await renderHook(() => layout.useIPadQrFrame(400, 100));
    expect(result.current).toEqual({ width: 0, height: 0 });
  });

  it("samping kamera: hanya untuk layar lebar mendatar", async () => {
    const portrait = load("ios", true, 820, 1180);
    const a = await renderHook(() => portrait.useScanSideBySide());
    expect(a.result.current).toBeUndefined();

    const landscape = load("ios", true, 1148, 802);
    const b = await renderHook(() => landscape.useScanSideBySide());
    expect(b.result.current).toEqual({ width: 420, height: 560 });

    const short = load("ios", true, 1024, 600);
    const c = await renderHook(() => short.useScanSideBySide());
    expect(c.result.current).toEqual({ width: 315, height: 420 });
  });
});
