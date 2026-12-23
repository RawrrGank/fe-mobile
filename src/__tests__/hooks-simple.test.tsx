import { act, renderHook } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import { Keyboard, Platform } from "react-native";

import { mmss, useCountdown } from "@/hooks/use-countdown";
import { useCopy } from "@/hooks/use-copy";
import { useKeyboardVisible } from "@/hooks/use-keyboard-visible";

jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn(async () => true) }));

describe("useCountdown", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  });
  afterEach(() => jest.useRealTimers());

  it("menghitung mundur tiap detik dan berhenti di nol", async () => {
    const target = new Date(Date.now() + 3000).toISOString();
    const { result } = await renderHook(() => useCountdown(target));
    expect(result.current).toBe(3);
    await act(async () => { jest.advanceTimersByTime(1000); });
    expect(result.current).toBe(2);
    await act(async () => { jest.advanceTimersByTime(5000); });
    expect(result.current).toBe(0);
  });

  it("tidak memasang interval saat target kosong", async () => {
    const spy = jest.spyOn(global, "setInterval");
    await renderHook(() => useCountdown(null));
    expect(spy.mock.calls.filter(([, ms]) => ms === 1000)).toHaveLength(0);
    await renderHook(() => useCountdown(new Date(Date.now() + 5000).toISOString()));
    expect(spy.mock.calls.filter(([, ms]) => ms === 1000)).toHaveLength(1);
    spy.mockRestore();
  });

  it("target yang baru muncul setelah lama menganggur dihitung dari jam saat ini, bukan jam lama", async () => {
    const { result, rerender } = await renderHook(({ t }: { t: string | null }) => useCountdown(t), {
      initialProps: { t: null as string | null },
    });
    await act(async () => { jest.advanceTimersByTime(30_000); });
    await rerender({ t: new Date(Date.now() + 60_000).toISOString() });
    await act(async () => { jest.advanceTimersByTime(0); });
    expect(result.current).toBe(60);
  });

  it("unmount menghentikan semua timer", async () => {
    const setSpy = jest.spyOn(global, "setInterval");
    const clearSpy = jest.spyOn(global, "clearInterval");
    const { unmount } = await renderHook(() => useCountdown(new Date(Date.now() + 5000).toISOString()));
    const ids = setSpy.mock.calls.map((call, i) => (call[1] === 1000 ? setSpy.mock.results[i].value : undefined)).filter(Boolean);
    expect(ids).toHaveLength(1);
    expect(clearSpy).not.toHaveBeenCalledWith(ids[0]);
    await unmount();
    expect(clearSpy).toHaveBeenCalledWith(ids[0]);
    setSpy.mockRestore();
    clearSpy.mockRestore();
  });

  it("0 bila target kosong", async () => {
    const { result } = await renderHook(() => useCountdown(null));
    expect(result.current).toBe(0);
  });

  it("target berubah menghitung ulang (reset)", async () => {
    const { result, rerender } = await renderHook(({ t }: { t: string }) => useCountdown(t), {
      initialProps: { t: new Date(Date.now() + 2000).toISOString() },
    });
    expect(result.current).toBe(2);
    await rerender({ t: new Date(Date.now() + 60_000).toISOString() });
    expect(result.current).toBe(60);
  });

  it("mmss memformat menit:detik", () => {
    expect(mmss(0)).toBe("00:00");
    expect(mmss(65)).toBe("01:05");
    expect(mmss(600)).toBe("10:00");
  });
});

describe("useCopy", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("menyalin teks, menandai kunci selama 1,5 detik", async () => {
    const { result } = await renderHook(() => useCopy());
    expect(result.current.copied).toBeUndefined();
    await act(async () => { result.current.copy("va", "123"); });
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith("123");
    expect(result.current.copied).toBe("va");
    await act(async () => { jest.advanceTimersByTime(1499); });
    expect(result.current.copied).toBe("va");
    await act(async () => { jest.advanceTimersByTime(2); });
    expect(result.current.copied).toBeUndefined();
  });

  it("salinan kedua mengganti kunci dan memulai ulang timer", async () => {
    const { result } = await renderHook(() => useCopy());
    await act(async () => { result.current.copy("a", "1"); });
    await act(async () => { jest.advanceTimersByTime(1000); });
    await act(async () => { result.current.copy("b", "2"); });
    await act(async () => { jest.advanceTimersByTime(1000); });
    expect(result.current.copied).toBe("b");
    await act(async () => { jest.advanceTimersByTime(600); });
    expect(result.current.copied).toBeUndefined();
  });
});

describe("useKeyboardVisible", () => {
  const original = Platform.OS;
  afterEach(() => { Platform.OS = original; jest.restoreAllMocks(); });

  function spy() {
    const handlers: Record<string, () => void> = {};
    const remove = jest.fn();
    jest.spyOn(Keyboard, "addListener").mockImplementation(((event: string, cb: () => void) => {
      handlers[event] = cb;
      return { remove };
    }) as never);
    return { handlers, remove };
  }

  it("iOS memakai event Will*", async () => {
    Platform.OS = "ios";
    const { handlers } = spy();
    const { result } = await renderHook(() => useKeyboardVisible());
    expect(result.current).toBe(false);
    await act(async () => handlers.keyboardWillShow());
    expect(result.current).toBe(true);
    await act(async () => handlers.keyboardWillHide());
    expect(result.current).toBe(false);
  });

  it("Android memakai event Did* dan melepas listener saat unmount", async () => {
    Platform.OS = "android";
    const { handlers, remove } = spy();
    const { result, unmount } = await renderHook(() => useKeyboardVisible());
    await act(async () => handlers.keyboardDidShow());
    expect(result.current).toBe(true);
    await act(async () => handlers.keyboardDidHide());
    expect(result.current).toBe(false);
    await unmount();
    expect(remove).toHaveBeenCalledTimes(2);
  });
});
