import NetInfo from "@react-native-community/netinfo";
import { focusManager, onlineManager } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";

/** Menyambungkan status jaringan dan app aktif ke TanStack Query. Di web bawaan peramban sudah cukup. */
export function useQueryLifecycle() {
  useEffect(() => {
    if (Platform.OS === "web") return;
    // `isConnected` bisa `null` sebelum diketahui; hanya `false` yang dianggap putus.
    onlineManager.setEventListener((setOnline) => NetInfo.addEventListener((state) => setOnline(state.isConnected !== false)));
    const subscription = AppState.addEventListener("change", (status) => focusManager.setFocused(status === "active"));
    return () => subscription.remove();
  }, []);
}
