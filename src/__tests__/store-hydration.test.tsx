import AsyncStorage from "@react-native-async-storage/async-storage";
import { renderHook, waitFor } from "@testing-library/react-native";

import { useAllHydrated } from "@/store/hydration";
import { useCart } from "@/store/cart-store";

it("gate terbuka setelah semua store selesai dibaca", async () => {
  const hook = await renderHook(() => useAllHydrated());
  await waitFor(() => expect(hook.result.current).toBe(true));
});

it("rehydrate mengisi kembali state dari simpanan", async () => {
  await AsyncStorage.setItem("pos-cart", JSON.stringify({ state: { items: [], note: "meja 2" }, version: 1 }));
  await useCart.persist.rehydrate();
  expect(useCart.getState().note).toBe("meja 2");
});
