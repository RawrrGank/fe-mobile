import { useRef, useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText, Icon, Keypad, type KeypadKey } from "@/components/ui";
import { PIN_LENGTH } from "@/store/app-lock-store";
import { colors } from "@/theme";

/** Layar isi PIN: judul, 6 titik, keypad. `onComplete` dipanggil begitu digit terakhir masuk. */
export function PinEntry({ title, subtitle, error, busy, corner, footer, onComplete }: {
  title: string;
  subtitle: string;
  error?: string;
  busy?: boolean;
  /** Isi sudut kiri bawah keypad, mis. tombol biometrik. */
  corner?: ReactNode;
  footer?: ReactNode;
  onComplete: (pin: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [count, setCount] = useState(0);
  // Ref, bukan state: ketukan cepat bisa tiba sebelum render berikutnya.
  const digits = useRef("");

  const press = (key: KeypadKey) => {
    if (busy) return;
    digits.current = key === "del" ? digits.current.slice(0, -1) : (digits.current + key).slice(0, PIN_LENGTH);
    const pin = digits.current;
    if (pin.length === PIN_LENGTH) digits.current = "";
    setCount(digits.current.length);
    if (pin.length === PIN_LENGTH) onComplete(pin);
  };

  return (
    <ScrollView style={styles.screen} bounces={false}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.head}>
        <Icon name="lock" size={32} color={colors.tealDeep} />
        <AppText variant="h1" center accessibilityRole="header">{title}</AppText>
        <AppText variant="small" color={colors.muted} center>{subtitle}</AppText>
        <View style={styles.dots} accessible accessibilityLabel={`${count} dari ${PIN_LENGTH} digit terisi`}>
          {Array.from({ length: PIN_LENGTH }, (_, index) => (
            <View key={index} style={[styles.dot, (busy || index < count) && styles.filled]} />
          ))}
        </View>
        <AppText variant="small" color={colors.danger} center accessibilityLiveRegion="polite" style={styles.error}>{error ?? ""}</AppText>
      </View>
      <View style={styles.pad}>
        <Keypad onKey={press} disabled={busy} corner={corner ?? null} />
        {footer}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { flexGrow: 1, justifyContent: "space-between", gap: 16, paddingHorizontal: 24 },
  head: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  dots: { flexDirection: "row", gap: 16, paddingTop: 16 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: colors.borderStrong },
  filled: { backgroundColor: colors.tealDeep, borderColor: colors.tealDeep },
  error: { minHeight: 40 },
  pad: { width: "100%", maxWidth: 420, alignSelf: "center", gap: 8 },
});
