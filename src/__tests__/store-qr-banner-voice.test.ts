import { clock, secondsLeft, useActiveQr, type ActiveQr } from "@/store/active-qr-store";
import { hideBanner, showBanner, useInAppBanner } from "@/store/in-app-banner-store";
import { useMerchantStatus, suspendedMessage } from "@/store/merchant-status-store";
import { usePaymentVoice } from "@/store/payment-voice-store";
import { useSession } from "@/store/session-store";

jest.mock("@/lib/session-storage", () => ({ readRefreshToken: jest.fn(), writeRefreshToken: jest.fn(async () => undefined) }));

const qr = (id: string, amount = 1000): ActiveQr => ({
  paymentId: id, outlet: null, amount, qrString: `qr-${id}`, validityPeriod: "2026-12-23T10:00:00Z",
});

beforeEach(async () => {
  await useSession.getState().logout();
  useActiveQr.getState().reset();
  useInAppBanner.setState({ current: undefined });
  useMerchantStatus.setState({ status: undefined, businessName: undefined });
});

describe("active-qr-store", () => {
  it("add menaruh QR terbaru di depan", () => {
    useActiveQr.getState().add(qr("a"));
    useActiveQr.getState().add(qr("b"));
    expect(useActiveQr.getState().items.map((i) => i.paymentId)).toEqual(["b", "a"]);
  });

  it("add dengan paymentId sama menggantikan dan memindahkannya ke depan", () => {
    useActiveQr.getState().add(qr("a", 1));
    useActiveQr.getState().add(qr("b"));
    useActiveQr.getState().add(qr("a", 2));
    const items = useActiveQr.getState().items;
    expect(items.map((i) => i.paymentId)).toEqual(["a", "b"]);
    expect(items[0].amount).toBe(2);
  });

  it("remove menghapus berdasarkan paymentId dan aman bila tidak ada", () => {
    useActiveQr.getState().add(qr("a"));
    useActiveQr.getState().remove("zzz");
    expect(useActiveQr.getState().items).toHaveLength(1);
    useActiveQr.getState().remove("a");
    expect(useActiveQr.getState().items).toEqual([]);
  });

  it("setDraft menggabungkan sebagian dan clearDraft mengosongkan", () => {
    useActiveQr.getState().setDraft({ amount: "5000" });
    useActiveQr.getState().setDraft({ note: "meja 3" });
    expect(useActiveQr.getState().draft).toEqual({ amount: "5000", note: "meja 3" });
    useActiveQr.getState().clearDraft();
    expect(useActiveQr.getState().draft).toEqual({ amount: "", note: "" });
  });

  it("reset mengosongkan item dan draft", () => {
    useActiveQr.getState().add(qr("a"));
    useActiveQr.getState().setDraft({ amount: "1" });
    useActiveQr.getState().reset();
    expect(useActiveQr.getState()).toMatchObject({ items: [], draft: { amount: "", note: "" } });
  });

  it("logout mengosongkan QR aktif", async () => {
    await useSession.getState().login({ fullName: "B", email: "b@x.id" });
    useActiveQr.getState().add(qr("a"));
    await useSession.getState().logout();
    expect(useActiveQr.getState().items).toEqual([]);
  });

  it("login tidak mengosongkan QR aktif", async () => {
    useActiveQr.getState().add(qr("a"));
    await useSession.getState().login({ fullName: "B", email: "b@x.id" });
    expect(useActiveQr.getState().items).toHaveLength(1);
  });

  it("secondsLeft membulatkan ke atas, tidak negatif, dan undefined bila kosong", () => {
    const now = Date.parse("2026-12-23T10:00:00Z");
    expect(secondsLeft("2026-12-23T10:01:00Z", now)).toBe(60);
    expect(secondsLeft("2026-12-23T10:00:00.500Z", now)).toBe(1);
    expect(secondsLeft("2026-12-23T09:59:00Z", now)).toBe(0);
    expect(secondsLeft(undefined, now)).toBeUndefined();
    expect(secondsLeft(null, now)).toBeUndefined();
    expect(secondsLeft("", now)).toBeUndefined();
  });

  it("secondsLeft memakai Date.now() secara default", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-23T10:00:00Z"));
    expect(secondsLeft("2026-12-23T10:00:30Z")).toBe(30);
    jest.useRealTimers();
  });

  it("secondsLeft dengan tanggal tak valid menghasilkan NaN", () => {
    // Anomali: validityPeriod rusak tidak dianggap kedaluwarsa (NaN, bukan 0/undefined).
    expect(secondsLeft("bukan-tanggal")).toBeNaN();
  });

  it("clock memformat menit:detik dengan nol di depan", () => {
    expect(clock(0)).toBe("0:00");
    expect(clock(5)).toBe("0:05");
    expect(clock(65)).toBe("1:05");
    expect(clock(600)).toBe("10:00");
  });
});

describe("in-app-banner-store", () => {
  it("showBanner menyetel banner dan mengembalikan id yang bertambah", () => {
    const a = showBanner({ title: "A" });
    const b = showBanner({ title: "B", tone: "success" });
    expect(b).toBe(a + 1);
    expect(useInAppBanner.getState().current).toMatchObject({ id: b, title: "B", tone: "success" });
  });

  it("banner baru menggantikan yang lama", () => {
    showBanner({ title: "A" });
    showBanner({ title: "B" });
    expect(useInAppBanner.getState().current?.title).toBe("B");
  });

  it("hideBanner tanpa id menutup banner apa pun", () => {
    showBanner({ title: "A" });
    hideBanner();
    expect(useInAppBanner.getState().current).toBeUndefined();
  });

  it("hideBanner dengan id lama tidak menutup banner yang lebih baru", () => {
    const old = showBanner({ title: "A" });
    showBanner({ title: "B" });
    hideBanner(old);
    expect(useInAppBanner.getState().current?.title).toBe("B");
  });

  it("hideBanner dengan id yang cocok menutup banner", () => {
    const id = showBanner({ title: "A" });
    hideBanner(id);
    expect(useInAppBanner.getState().current).toBeUndefined();
  });

  it("hideBanner aman saat tidak ada banner", () => {
    expect(() => hideBanner(1)).not.toThrow();
  });

  it("opsi varian payment dan onPress tersimpan", () => {
    const onPress = jest.fn();
    showBanner({ title: "Rp1", variant: "payment", eyebrow: "Masuk", extra: "dan 2 lain", duration: 1000, onPress });
    const cur = useInAppBanner.getState().current!;
    expect(cur).toMatchObject({ variant: "payment", eyebrow: "Masuk", extra: "dan 2 lain", duration: 1000 });
    cur.onPress?.();
    expect(onPress).toHaveBeenCalled();
  });
});

describe("payment-voice-store", () => {
  it("nilai default", () => {
    expect(usePaymentVoice.getState()).toEqual({ enabled: false, banner: true, speakAmount: true, outletId: "all" });
  });

  it("setState memperbarui sebagian preferensi", () => {
    usePaymentVoice.setState({ enabled: true, outletId: "o1" });
    expect(usePaymentVoice.getState()).toMatchObject({ enabled: true, banner: true, outletId: "o1" });
    usePaymentVoice.setState({ enabled: false, outletId: "all" });
  });
});

describe("merchant-status-store", () => {
  it("awalnya kosong", () => {
    expect(useMerchantStatus.getState()).toEqual({ status: undefined, businessName: undefined });
  });

  it("menyimpan status dan nama usaha", () => {
    useMerchantStatus.setState({ status: "ACTIVE", businessName: "Toko Budi" });
    expect(useMerchantStatus.getState()).toMatchObject({ status: "ACTIVE", businessName: "Toko Budi" });
  });

  it("suspendedMessage tetap", () => {
    expect(suspendedMessage).toBe("Merchant ditangguhkan. Data usaha tetap bisa dilihat.");
  });
});
