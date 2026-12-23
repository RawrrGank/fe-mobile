import { useRef, type ReactNode } from "react";
import { Pressable, StyleSheet } from "react-native";
import Swipeable, { type SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";

import { colors, radius } from "@/theme";

import { AppText } from "./app-text";
import { Icon } from "./icon";

/**
 * Geser baris ke kiri untuk memunculkan tombol Hapus (react-native-gesture-handler). Menghapus tetap lewat
 * ketukan tombol, bukan geseran penuh, supaya tidak terhapus tanpa sengaja. Geser hanya tambahan: baris harus
 * tetap punya tombol Hapus biasa untuk pembaca layar. `children` diberi latar putih agar tombol tidak tembus.
 */
export function SwipeToDelete({ label, onDelete, children }: { label: string; onDelete: () => void; children: ReactNode }) {
  const ref = useRef<SwipeableMethods>(null);
  return (
    <Swipeable
      ref={ref}
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      containerStyle={styles.container}
      renderRightActions={() => (
        <Pressable
          // Pembaca layar memakai tombol Hapus biasa di dalam baris; panel geser disembunyikan agar tidak ganda.
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          accessibilityLabel={label}
          testID="btn-swipe-delete"
          onPress={() => { ref.current?.close(); onDelete(); }}
          style={styles.action}
        >
          <Icon name="trash" size={18} color={colors.white} />
          <AppText variant="caption" color={colors.white} weight="bold">Hapus</AppText>
        </Pressable>
      )}
    >
      {children}
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.white },
  action: { width: 84, backgroundColor: colors.danger, alignItems: "center", justifyContent: "center", gap: 2, borderRadius: radius.sm },
});
