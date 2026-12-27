import { router } from "expo-router";
import { useCallback, useRef } from "react";
import { Alert } from "react-native";

import { confirmDialog } from "@/components/ui/organisms/dialog";
import { auth } from "@/services/auth";
import { cartTotals, useCart } from "@/store/cart-store";
import { useOnboarding } from "@/store/onboarding-store";
import { useAuthStore, withSession } from "@/store/session-store";

/** T-7: keluar membuang keranjang Kasir (juga yang tersimpan di perangkat). Tanyakan dulu bila berisi. */
function confirmDiscardCart(count: number) {
  return new Promise<boolean>((resolve) => {
    confirmDialog(
      `Keluar dan buang ${count} item?`,
      "Keranjang belum dibayar. Order QRIS yang menunggu tetap bisa dibuka lagi setelah masuk.",
      [
        { text: "Tetap di sini", style: "cancel", onPress: () => resolve(false) },
        { text: "Buang & keluar", style: "destructive", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/**
 * Ends the session on this device (and optionally on all devices, AUTH-10).
 * `force` skips the cart question: the app lock covers the screen, so its dialog could not be answered.
 */
export function useLogout() {
  const busy = useRef(false);
  return useCallback(async (all = false, force = false) => {
    if (busy.current) return;
    busy.current = true;
    const items = cartTotals(useCart.getState().items).count;
    if (!force && items > 0 && !(await confirmDiscardCart(items))) {
      busy.current = false;
      return;
    }
    try {
      if (useAuthStore.getState().token) {
        await withSession(async (token) => {
          const tokens = useAuthStore.getState().token;
          if (all) await auth.logoutAll(token);
          else if (tokens) await auth.logout(tokens);
        });
      }
    } catch {
      Alert.alert("Keluar", all ? "Sesi di perangkat lain belum berhasil dicabut." : "Sesi belum berhasil dicabut di server.");
    } finally {
      try {
        await useAuthStore.getState().logout();
      } catch {
        Alert.alert("Keluar", "Sesi tersimpan belum berhasil dihapus dari perangkat.");
      }
      useOnboarding.getState().reset();
      busy.current = false;
      router.replace("/login");
    }
  }, []);
}
