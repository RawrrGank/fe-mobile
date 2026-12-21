import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/theme";

import { AppText } from "../atoms/app-text";
import { Icon } from "../atoms/icon";

/**
 * Bottom sheet with grab handle (prototype `.ov` + `.sh`). Tap the dim area to close,
 * unless `dismissable` is false (e.g. a one-time password that must be acknowledged, T-9).
 */
export function BottomSheet({
  visible,
  onClose,
  title,
  children,
  dismissable = true,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  dismissable?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={dismissable ? onClose : () => undefined} statusBarTranslucent>
      <Pressable style={styles.overlay} onPress={dismissable ? onClose : undefined} accessibilityLabel={dismissable ? "Tutup" : undefined}>
        <Pressable style={[styles.sheet, { paddingBottom: 28 + insets.bottom }]} onPress={() => undefined} accessibilityViewIsModal>
          <View style={styles.grab} />
          <AppText style={{ fontFamily: fonts.bold, fontSize: 17 }}>{title}</AppText>
          <ScrollView style={{ maxHeight: 420 }} bounces={false}>
            <View style={{ gap: 10 }}>{children}</View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** One row in a sheet list (prototype `.opt`). */
export function SheetOption({ label, selected, disabled, onPress }: { label: string; selected?: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={styles.opt} accessibilityRole="button" accessibilityState={{ selected: !!selected, disabled: !!disabled }}>
      <AppText style={{ fontFamily: fonts.semibold, flex: 1 }}>{label}</AppText>
      {selected ? <Icon name="check" size={18} color={colors.tealDark} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingTop: 8,
    paddingHorizontal: 16,
    gap: 10,
  },
  grab: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: "center", marginBottom: 6 },
  opt: { minHeight: 52, flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: colors.divider },
});
