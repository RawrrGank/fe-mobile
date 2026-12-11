import { router } from "expo-router";
import { useCallback, useRef } from "react";
import { Alert } from "react-native";

import { auth } from "@/services/auth";
import { useCart } from "@/store/cart-store";
import { useOnboarding } from "@/store/onboarding-store";
import { usePos } from "@/store/pos-store";
import { useSession, withSession } from "@/store/session-store";

/** Ends the session on this device (and optionally on all devices, AUTH-10). */
export function useLogout() {
  const busy = useRef(false);
  return useCallback(async (all = false) => {
    if (busy.current) return;
    busy.current = true;
    try {
      if (useSession.getState().tokens) {
        await withSession(async (token) => {
          const tokens = useSession.getState().tokens;
          if (all) await auth.logoutAll(token);
          else if (tokens) await auth.logout(tokens);
        });
      }
    } catch {
      Alert.alert("Keluar", all ? "Sesi di perangkat ini sudah ditutup. Pencabutan sesi lain gagal." : "Sesi di perangkat sudah ditutup. Pencabutan sesi di server gagal.");
    } finally {
      useSession.getState().logout();
      useOnboarding.getState().reset();
      useCart.getState().clear();
      usePos.getState().reset();
      busy.current = false;
      router.replace("/login");
    }
  }, []);
}
