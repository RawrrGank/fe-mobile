import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";

import { colors, fonts, radius, shadow } from "@/theme";

import { AppText } from "../molecules/app-text";
import { Icon, type IconName } from "../molecules/icon";

const MIN_WIDTH = 240;
const EDGE = 12;

export type FilterOption = { value: string; label: string; disabled?: boolean };

/**
 * Filter dropdown from the design: white pill (optional leading icon) that opens a menu anchored under it.
 * The selected row is tinted teal. Pass `open`/`onOpenChange` to control it from outside.
 */
export function FilterDropdown({
  label,
  options,
  value,
  onChange,
  icon,
  disabled,
  testID,
  accessibilityLabel,
  menuLabel,
  open: controlled,
  onOpenChange,
  header,
  footer,
}: {
  label: string;
  options: readonly FilterOption[];
  value: string;
  onChange: (value: string) => void;
  icon?: IconName;
  /** true: the pill is only a label (no chevron, no menu), e.g. a cashier's fixed outlet */
  disabled?: boolean;
  testID?: string;
  accessibilityLabel?: string;
  menuLabel?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** extra content above / below the options (hint, loading, retry) */
  header?: ReactNode;
  footer?: ReactNode;
}) {
  const anchor = useRef<ComponentRef<typeof View>>(null);
  const { width, height } = useWindowDimensions();
  const [own, setOwn] = useState(false);
  const [at, setAt] = useState({ x: 16, y: 120, w: 0, h: 40 });
  const open = controlled ?? own;
  const setOpen = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };

  const show = () => {
    setOpen(true);
    // Opens right away; the position settles once the pill has been measured.
    anchor.current?.measureInWindow?.((x: number, y: number, w: number, h: number) => setAt({ x, y, w, h }));
  };

  const menuWidth = Math.min(Math.max(MIN_WIDTH, at.w), width - EDGE * 2);
  const left = Math.max(EDGE, Math.min(at.x, width - menuWidth - EDGE));
  const below = height - (at.y + at.h) - 6 - EDGE * 2;
  const above = below < 200 && at.y > below;

  return (
    <>
      <View ref={anchor} collapsable={false} style={styles.anchor}>
        <Pressable
          onPress={show}
          disabled={disabled}
          accessibilityRole={disabled ? "text" : "button"}
          accessibilityState={{ expanded: open }}
          accessibilityLabel={accessibilityLabel}
          testID={testID}
          style={({ pressed }) => [styles.pill, pressed && { backgroundColor: colors.surface }]}
        >
          {icon ? <Icon name={icon} size={16} /> : null}
          <AppText numberOfLines={1} style={styles.label}>{label}</AppText>
          {disabled ? null : <Icon name="down" size={14} />}
        </Pressable>
      </View>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Tutup" />
        <View
          accessibilityViewIsModal
          accessibilityLabel={menuLabel}
          style={[styles.menu, { width: menuWidth, left }, above
            ? { bottom: height - at.y + 6, maxHeight: at.y - EDGE * 3 }
            : { top: at.y + at.h + 6, maxHeight: below }]}
        >
          <ScrollView bounces={false} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
            {header}
            {options.map((option) => {
              const on = option.value === value;
              return (
                <Pressable
                  key={option.value}
                  disabled={option.disabled}
                  onPress={() => {
                    setOpen(false);
                    onChange(option.value);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on, disabled: !!option.disabled }}
                  style={({ pressed }) => [styles.option, pressed && { backgroundColor: colors.surface }, on && styles.optionOn]}
                >
                  <AppText style={{ fontFamily: on ? fonts.bold : fonts.semibold, fontSize: 14 }}
                    color={option.disabled ? colors.disabledText : colors.ink}>{option.label}</AppText>
                </Pressable>
              );
            })}
            {footer}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  anchor: { flexShrink: 1, maxWidth: "100%" },
  pill: {
    flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40, paddingHorizontal: 10,
    borderRadius: radius.pill, borderWidth: 1, borderColor: colors.chipBorder, backgroundColor: colors.white,
  },
  label: { fontFamily: fonts.bold, fontSize: 13, flexShrink: 1 },
  backdrop: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  menu: {
    position: "absolute", backgroundColor: colors.white, borderWidth: 1, borderColor: colors.borderSoft,
    borderRadius: 16, ...shadow.menu,
  },
  list: { padding: 16, gap: 4 },
  option: { minHeight: 44, justifyContent: "center", paddingHorizontal: 12, borderRadius: 10 },
  optionOn: { backgroundColor: colors.menuSelected },
});
