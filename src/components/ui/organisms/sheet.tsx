import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/theme";

import { AppText } from "../molecules/app-text";
import { Icon } from "../molecules/icon";

/**
 * Overlay dialog from the design: white card (radius 18) centred over the dim area, title with a close
 * button. Tap the dim area or × to close, unless `dismissable` is false (e.g. a one-time password that
 * must be acknowledged, T-9). The export keeps its old name so existing screens keep working.
 */
export function BottomSheet({
  visible,
  onClose,
  title,
  children,
  dismissable = true,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  dismissable?: boolean;
  /** actions pinned under a divider, e.g. Batal / Reset */
  footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={dismissable ? onClose : () => undefined} statusBarTranslucent>
      {/* The modal has its own native view, outside the screen's keyboard avoidance. */}
      <KeyboardAvoidingView style={styles.overlay} behavior="padding">
        <Pressable style={[styles.backdrop, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }]}
          onPress={dismissable ? onClose : undefined} accessibilityLabel={dismissable ? "Tutup" : undefined}>
          <Pressable style={styles.card} onPress={() => undefined} accessibilityViewIsModal>
            <View style={styles.head}>
              <AppText accessibilityRole="header" style={styles.title}>{title}</AppText>
              {dismissable ? (
                <Pressable style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Tutup dialog" testID="btn-dialog-close">
                  <Icon name="x" size={18} />
                </Pressable>
              ) : null}
            </View>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.body} bounces={false} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** One row in a dialog list (prototype `.opt`). */
export function SheetOption({ label, selected, disabled, onPress }: { label: string; selected?: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.opt, selected && styles.optOn]} accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}>
      <AppText style={{ fontFamily: selected ? fonts.bold : fonts.semibold, flex: 1 }} color={disabled ? colors.disabledText : colors.ink}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay },
  backdrop: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 8 },
  card: { width: "100%", maxWidth: 480, flexShrink: 1, backgroundColor: colors.white, borderRadius: 18, overflow: "hidden" },
  head: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 16, paddingRight: 6, paddingTop: 10 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, paddingVertical: 8 },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  scroll: { flexGrow: 0, flexShrink: 1 },
  body: { gap: 10, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 16 },
  footer: { flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.divider },
  opt: { minHeight: 44, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, borderRadius: 10 },
  optOn: { backgroundColor: colors.menuSelected },
});
