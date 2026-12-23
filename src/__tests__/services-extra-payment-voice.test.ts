import { router } from "expo-router";
import * as Speech from "expo-speech";
import { AppState } from "react-native";

import { announceDemoPayment, bannerDemoPayment, showPaymentBanner, speakPayment } from "@/services/payment-voice";
import { useInAppBanner } from "@/store/in-app-banner-store";
import { usePaymentVoice } from "@/store/payment-voice-store";

jest.mock("expo-speech", () => ({ speak: jest.fn(), stop: jest.fn(), getAvailableVoicesAsync: jest.fn() }));

const original = AppState.currentState ?? "active";
const setAppState = (state: string) => { (AppState as { currentState: string }).currentState = state; };
const speech = Speech as jest.Mocked<typeof Speech>;
const voice = (language: string, identifier: string = `v-${language}`) => ({ language, identifier }) as Speech.Voice;
const spoken = () => speech.speak.mock.calls.map(([text]) => text);

beforeEach(() => {
  jest.clearAllMocks();
  speech.getAvailableVoicesAsync.mockResolvedValue([voice("id-ID")]);
  useInAppBanner.setState({ current: undefined });
  usePaymentVoice.setState({ enabled: false, banner: true, speakAmount: true, outletId: "all" });
  setAppState("active");
});
afterEach(() => { jest.restoreAllMocks(); setAppState(original); });

describe("speakPayment: terbilang rupiah", () => {
  it.each([
    [0, "nol"], [7, "tujuh"], [10, "sepuluh"], [11, "sebelas"], [15, "lima belas"], [19, "sembilan belas"],
    [20, "dua puluh"], [21, "dua puluh satu"], [99, "sembilan puluh sembilan"],
    [100, "seratus"], [101, "seratus satu"], [111, "seratus sebelas"], [200, "dua ratus"], [999, "sembilan ratus sembilan puluh sembilan"],
    [1_000, "seribu"], [1_500, "seribu lima ratus"], [2_000, "dua ribu"], [11_000, "sebelas ribu"], [45_000, "empat puluh lima ribu"],
    [100_000, "seratus ribu"], [1_000_000, "satu juta"], [2_500_000, "dua juta lima ratus ribu"],
    [1_000_000_000, "satu miliar"], [3_000_000_000_000, "tiga triliun"],
    [1_000_000_000_000_000, "satu kuadriliun"],
  ])("%i -> %s", async (amount, words) => {
    await speakPayment(amount, true);
    expect(spoken()).toEqual([`Pembayaran Kris Wonder diterima, ${words} rupiah.`]);
  });

  it("membulatkan nominal desimal", async () => {
    await speakPayment(1999.6, true);
    expect(spoken()).toEqual(["Pembayaran Kris Wonder diterima, dua ribu rupiah."]);
  });

  it("tanpa nominal bila speakAmount mati, negatif, atau di luar safe integer", async () => {
    for (const [amount, flag] of [[5000, false], [-1, true], [Number.MAX_SAFE_INTEGER * 2, true], [NaN, true]] as const) {
      await speakPayment(amount, flag);
    }
    expect(new Set(spoken())).toEqual(new Set(["Pembayaran Kris Wonder diterima."]));
    expect(spoken()).toHaveLength(4);
  });

  it("memakai bahasa id-ID dan identifier suara Indonesia", async () => {
    await speakPayment(1000, true);
    expect(speech.speak).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ language: "id-ID", voice: "v-id-ID" }));
  });
});

describe("speakPayment: pemilihan suara dan error", () => {
  it("lebih memilih id-ID persis; mengenali id_ID, in, ind-*, dan mengabaikan bahasa lain", async () => {
    speech.getAvailableVoicesAsync.mockResolvedValue([voice("id", "short"), voice("id_ID", "exact")]);
    await speakPayment(1, true);
    expect(speech.speak.mock.calls[0][1]).toMatchObject({ voice: "exact" });

    speech.getAvailableVoicesAsync.mockResolvedValue([voice("en-US"), voice("IN", "legacy")]);
    await speakPayment(1, true);
    expect(speech.speak.mock.calls[1][1]).toMatchObject({ voice: "legacy" });

    speech.getAvailableVoicesAsync.mockResolvedValue([voice("ind-ID", "ind")]);
    await speakPayment(1, true);
    expect(speech.speak.mock.calls[2][1]).toMatchObject({ voice: "ind" });
  });

  it("tanpa suara Indonesia -> onError ramah dan tidak berbicara", async () => {
    speech.getAvailableVoicesAsync.mockResolvedValue([voice("en-US"), voice("indigo")]);
    const onError = jest.fn();
    await speakPayment(1, true, onError);
    expect(onError).toHaveBeenCalledWith("Suara bahasa Indonesia belum tersedia di perangkat ini.");
    expect(speech.speak).not.toHaveBeenCalled();
  });

  it("shouldPlay false setelah daftar suara dimuat -> diam tanpa error", async () => {
    const onError = jest.fn();
    await speakPayment(1, true, onError, () => false);
    expect(speech.speak).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it("getAvailableVoicesAsync gagal -> pesan gagal putar; tanpa onError tidak melempar", async () => {
    speech.getAvailableVoicesAsync.mockRejectedValue(new Error("x"));
    const onError = jest.fn();
    await speakPayment(1, true, onError);
    expect(onError).toHaveBeenCalledWith("Suara gagal diputar. Periksa pengaturan suara perangkat.");
    await expect(speakPayment(1, true)).resolves.toBeUndefined();
  });

  it("callback onError dari Speech.speak diteruskan sebagai pesan gagal putar", async () => {
    const onError = jest.fn();
    await speakPayment(1, true, onError);
    (speech.speak.mock.calls[0][1] as { onError: () => void }).onError();
    expect(onError).toHaveBeenCalledWith("Suara gagal diputar. Periksa pengaturan suara perangkat.");
  });

  it("daftar suara tak kunjung datang dalam 3 detik -> dianggap kosong", async () => {
    jest.useFakeTimers();
    try {
      speech.getAvailableVoicesAsync.mockReturnValue(new Promise(() => {}));
      const onError = jest.fn();
      const run = speakPayment(1, true, onError);
      await jest.advanceTimersByTimeAsync(3_000);
      await run;
      expect(onError).toHaveBeenCalledWith("Suara bahasa Indonesia belum tersedia di perangkat ini.");
    } finally {
      jest.useRealTimers();
    }
  });
});

describe("announceDemoPayment", () => {
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  it("diam bila suara mati atau app tidak aktif", async () => {
    announceDemoPayment(1000);
    usePaymentVoice.setState({ enabled: true });
    setAppState("background");
    announceDemoPayment(1000);
    await flush();
    expect(speech.speak).not.toHaveBeenCalled();
  });

  it("bicara sesuai preferensi speakAmount dan filter outlet", async () => {
    usePaymentVoice.setState({ enabled: true, speakAmount: false, outletId: "o1" });
    announceDemoPayment(1000, "o2");
    announceDemoPayment(1000, "o1");
    announceDemoPayment(1000);
    await flush();
    expect(spoken()).toEqual(["Pembayaran Kris Wonder diterima.", "Pembayaran Kris Wonder diterima."]);
    usePaymentVoice.setState({ outletId: "all", speakAmount: true });
    announceDemoPayment(1000, "o9");
    await flush();
    expect(spoken()[2]).toContain("seribu rupiah");
  });
});

describe("showPaymentBanner / bannerDemoPayment", () => {
  const current = () => useInAppBanner.getState().current!;
  const at = "2026-01-05T07:30:00.000Z"; // 14:30 WIB

  it("banner pembayaran: eyebrow, nominal, sumber dan jam WIB; Date maupun string ISO", () => {
    showPaymentBanner(45_000, "QRIS Statis", at);
    expect(current()).toMatchObject({ variant: "payment", eyebrow: "Pembayaran diterima", message: "QRIS Statis · 14:30 WIB", extra: undefined });
    expect(current().title.replace(/\s/g, " ")).toMatch(/Rp\s?45\.000/);
    showPaymentBanner(1000, "POS", new Date(at));
    expect(current().message).toBe("POS · 14:30 WIB");
  });

  it("tanpa open: banner tidak bisa ditekan", () => {
    showPaymentBanner(1000, "POS", at);
    expect(current().onPress).toBeUndefined();
  });

  it("dengan open + paymentId membuka detail pembayaran", () => {
    showPaymentBanner(1000, "POS", at, { paymentId: "p1" });
    current().onPress!();
    expect(router.push).toHaveBeenCalledWith({ pathname: "/transactions/[id]", params: { id: "p1" } });
  });

  it("dengan open tanpa paymentId membuka Riwayat", () => {
    showPaymentBanner(1000, "POS", at, {});
    current().onPress!();
    expect(router.push).toHaveBeenCalledWith("/transactions");
  });

  it("pembayaran yang datang saat banner masih tampil dilipat: 'dan N pembayaran lain' dan tap ke Riwayat", () => {
    showPaymentBanner(1000, "POS", at, { paymentId: "p1" });
    showPaymentBanner(2000, "POS", at, { paymentId: "p2" });
    expect(current().extra).toBe("dan 1 pembayaran lain");
    showPaymentBanner(3000, "POS", at, { paymentId: "p3" });
    expect(current().extra).toBe("dan 2 pembayaran lain");
    current().onPress!();
    expect(router.push).toHaveBeenCalledWith("/transactions");
  });

  it("setelah banner hilang, penghitung lipatan mulai dari awal", () => {
    showPaymentBanner(1000, "POS", at);
    showPaymentBanner(1000, "POS", at);
    useInAppBanner.setState({ current: undefined });
    showPaymentBanner(1000, "POS", at);
    expect(current().extra).toBeUndefined();
  });

  it("bannerDemoPayment menghormati preferensi banner dan status app", () => {
    usePaymentVoice.setState({ banner: false });
    bannerDemoPayment(1000, "POS", at);
    expect(useInAppBanner.getState().current).toBeUndefined();
    usePaymentVoice.setState({ banner: true });
    setAppState("inactive");
    bannerDemoPayment(1000, "POS", at);
    expect(useInAppBanner.getState().current).toBeUndefined();
    setAppState("active");
    bannerDemoPayment(1000, "POS", at);
    expect(current().variant).toBe("payment");
  });
});
