import AsyncStorage from "@react-native-async-storage/async-storage";

import { notificationTarget } from "@/services/notifications";
import { useCart } from "@/store/cart-store";
import { useOutletStore } from "@/store/outlet-store";

describe("persist", () => {
  it("menyimpan keranjang dan outlet terpilih ke AsyncStorage", async () => {
    useCart.getState().add({ productId: "p1", name: "Kopi", price: 12000 });
    useOutletStore.getState().select("o1");
    expect(JSON.parse((await AsyncStorage.getItem("pos-cart"))!).state.items).toHaveLength(1);
    expect(JSON.parse((await AsyncStorage.getItem("outlet-selection"))!).state.selectedOutletId).toBe("o1");
  });

  it("mengosongkan simpanan saat reset/clear (logout)", async () => {
    useCart.getState().clear();
    useOutletStore.getState().reset();
    expect(JSON.parse((await AsyncStorage.getItem("pos-cart"))!).state.items).toEqual([]);
    expect(JSON.parse((await AsyncStorage.getItem("outlet-selection"))!).state.selectedOutletId).toBeNull();
  });
});

describe("notifikasi settlement", () => {
  it.each(["SETTLEMENT_SUCCESS", "SETTLEMENT_FAILED"] as const)("%s membuka detail settlement", (type) => {
    expect(notificationTarget({ type, link: "/settlements/stl-1" })).toEqual({
      pathname: "/settlements/[id]", params: { id: "stl-1" },
    });
  });
});

describe("persist preferensi suara dan draf QR", () => {
  const { usePaymentVoice } = require("@/store/payment-voice-store");
  const { useActiveQr } = require("@/store/active-qr-store");
  const { useAuthStore } = require("@/store/session-store");

  it("menyimpan preferensi suara dan hanya draf nominal dari QR aktif", async () => {
    usePaymentVoice.setState({ enabled: true, outletId: "o9" });
    useActiveQr.getState().setDraft({ amount: "25000" });
    useActiveQr.getState().add({ paymentId: "p1", outlet: null, amount: 1, qrString: "x", validityPeriod: "2026-12-23T10:00:00Z" });
    expect(JSON.parse((await AsyncStorage.getItem("payment-voice-preferences"))!).state).toMatchObject({ enabled: true, outletId: "o9" });
    const saved = JSON.parse((await AsyncStorage.getItem("active-qr-draft"))!).state;
    expect(saved).toEqual({ draft: { amount: "25000", note: "" } });
  });

  it("logout mengembalikan preferensi suara ke bawaan", async () => {
    await useAuthStore.getState().login({ fullName: "A", email: "a@b.c" });
    usePaymentVoice.setState({ enabled: true });
    await useAuthStore.getState().logout();
    expect(usePaymentVoice.getState()).toEqual({ enabled: false, banner: true, speakAmount: true, outletId: "all" });
    expect(useActiveQr.getState().draft).toEqual({ amount: "", note: "" });
  });
});
