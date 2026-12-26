import { act, renderHook } from "@testing-library/react-native";
import { AppState } from "react-native";

import { usePaymentVoiceFeed } from "@/hooks/use-payment-voice-feed";
import { ApiError } from "@/services/http";
import { showPaymentBanner, speakPayment } from "@/services/payment-voice";
import { confirmVoicePayment, recentVoicePayments } from "@/services/payment-voice-feed";
import { usePaymentVoice } from "@/store/payment-voice-store";
import { useAuthStore } from "@/store/session-store";

jest.mock("@/services/http", () => {
  const actual = jest.requireActual("@/services/http");
  return { ...actual, useMock: false };
});
jest.mock("@/services/payment-voice", () => ({ showPaymentBanner: jest.fn(), speakPayment: jest.fn(async () => undefined) }));
jest.mock("@/services/payment-voice-feed", () => ({
  VOICE_PAYMENT_LOOKBACK_MS: 20 * 60_000,
  recentVoicePayments: jest.fn(),
  confirmVoicePayment: jest.fn(),
}));

const recent = recentVoicePayments as jest.Mock;
const confirm = confirmVoicePayment as jest.Mock;
const user = { fullName: "B", email: "b@x.id", role: "OWNER" } as never;
const pay = (id: string, createdAt: number) => ({ id, amount: 10000, createdAt, label: "QRIS", outletName: "Pusat" });
let appStateHandler: (s: string) => void;
const remove = jest.fn();

const tick = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  jest.clearAllMocks();
  usePaymentVoice.setState({ enabled: true, banner: true, speakAmount: true });
  useAuthStore.setState({ user });
  Object.defineProperty(AppState, "currentState", { value: "active", configurable: true });
  jest.spyOn(AppState, "addEventListener").mockImplementation(((_: string, cb: (s: string) => void) => {
    appStateHandler = cb;
    return { remove };
  }) as never);
  recent.mockResolvedValue([]);
});
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); });

describe("usePaymentVoiceFeed", () => {
  it("tidak polling bila belum siap, tanpa user, atau preferensi mati", async () => {
    await renderHook(() => usePaymentVoiceFeed(false));
    usePaymentVoice.setState({ enabled: false, banner: false });
    await renderHook(() => usePaymentVoiceFeed(true));
    usePaymentVoice.setState({ enabled: true });
    useAuthStore.setState({ user: null });
    await renderHook(() => usePaymentVoiceFeed(true));
    await tick(3000);
    expect(recent).not.toHaveBeenCalled();
  });

  it("polling tiap detik; pembayaran lama baseline tidak diumumkan, yang baru diumumkan sekali", async () => {
    const old = pay("old", Date.now() - 60_000);
    recent.mockResolvedValue([old]);
    await renderHook(() => usePaymentVoiceFeed(true));
    await tick(0);
    expect(recent).toHaveBeenCalledTimes(1);
    expect(showPaymentBanner).not.toHaveBeenCalled();

    recent.mockResolvedValue([old, pay("new", Date.now() + 500)]);
    await tick(1000);
    expect(showPaymentBanner).toHaveBeenCalledTimes(1);
    expect(speakPayment).toHaveBeenCalledTimes(1);
    await tick(1000);
    expect(showPaymentBanner).toHaveBeenCalledTimes(1);
  });

  it("pembayaran non-QRIS (confirm false) tidak diumumkan; undefined dilewati", async () => {
    recent.mockResolvedValue([]);
    await renderHook(() => usePaymentVoiceFeed(true));
    await tick(0);
    confirm.mockResolvedValueOnce(false);
    recent.mockResolvedValue([{ ...pay("cash", Date.now() + 500), confirmMethod: "CASH" }]);
    await tick(1000);
    expect(confirm).toHaveBeenCalledWith("cash");
    expect(showPaymentBanner).not.toHaveBeenCalled();
  });

  it("gagal: backoff eksponensial; 429 memakai Retry-After", async () => {
    recent.mockRejectedValue(new Error("down"));
    await renderHook(() => usePaymentVoiceFeed(true));
    await tick(0);
    expect(recent).toHaveBeenCalledTimes(1);
    await tick(1999);
    expect(recent).toHaveBeenCalledTimes(1);
    await tick(1);
    expect(recent).toHaveBeenCalledTimes(2);
    await tick(3999);
    expect(recent).toHaveBeenCalledTimes(2);
    await tick(1);
    expect(recent).toHaveBeenCalledTimes(3);
  });

  it("429 dengan Retry-After menunggu sesuai header", async () => {
    recent.mockRejectedValue(new ApiError(429, "slow", undefined, undefined, undefined, 10));
    await renderHook(() => usePaymentVoiceFeed(true));
    await tick(0);
    await tick(9999);
    expect(recent).toHaveBeenCalledTimes(1);
    await tick(1);
    expect(recent).toHaveBeenCalledTimes(2);
  });

  it("berhenti saat app ke background, lanjut saat aktif, dan bersih saat unmount", async () => {
    const { unmount } = await renderHook(() => usePaymentVoiceFeed(true));
    await tick(0);
    expect(recent).toHaveBeenCalledTimes(1);
    await act(async () => appStateHandler("background"));
    await tick(5000);
    expect(recent).toHaveBeenCalledTimes(1);
    await act(async () => appStateHandler("active"));
    await tick(0);
    expect(recent).toHaveBeenCalledTimes(2);
    await unmount();
    expect(remove).toHaveBeenCalled();
    await tick(5000);
    expect(recent).toHaveBeenCalledTimes(2);
  });

  it("kasir: banner tanpa tautan paymentId", async () => {
    useAuthStore.setState({ user: { ...(user as object), role: "CASHIER" } as never });
    await renderHook(() => usePaymentVoiceFeed(true));
    await tick(0);
    recent.mockResolvedValue([pay("n", Date.now() + 500)]);
    await tick(1000);
    expect((showPaymentBanner as jest.Mock).mock.calls[0][3]).toBeUndefined();
  });
});
