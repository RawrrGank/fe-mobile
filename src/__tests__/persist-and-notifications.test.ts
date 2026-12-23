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
