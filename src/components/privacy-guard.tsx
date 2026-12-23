import { useEffect, useState } from "react";
import { AppState, Platform, StyleSheet, View } from "react-native";
import { FullWindowOverlay } from "react-native-screens";

import { Logo } from "@/components/ui";
import { colors } from "@/theme";

/**
 * Menutup layar saat app tidak sedang dipakai, agar nominal tidak terlihat di App Switcher.
 * iOS memberi `inactive` sebelum mengambil cuplikan. Android hanya memberi `background`, sering setelah cuplikan
 * recents diambil, jadi perlindungan penuh di Android butuh `FLAG_SECURE` (modul native dan APK baru).
 * Event `blur` Android sengaja tidak dipakai: `Modal` (semua sheet) juga memicunya.
 */
export function PrivacyGuard() {
  const [covered, setCovered] = useState(false);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => setCovered(state !== "active"));
    return () => subscription.remove();
  }, []);

  if (!covered) return null;
  const cover = (
    <View style={styles.cover} testID="privacy-cover" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Logo />
    </View>
  );
  // Di iOS, overlay jendela juga menutupi modal dan sheet.
  return Platform.OS === "ios" ? <FullWindowOverlay>{cover}</FullWindowOverlay> : cover;
}

const styles = StyleSheet.create({
  cover: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.white },
});
