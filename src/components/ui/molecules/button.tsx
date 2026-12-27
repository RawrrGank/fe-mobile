import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, fonts, radius } from "@/theme";

import { AppText } from "./app-text";
import { Icon, type IconName } from "./icon";

type Variant = "primary" | "tonal" | "outline" | "dark" | "danger" | "link";

type Props = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: "md" | "sm";
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Pill button from the prototype (.btn, .btn.o, .btn.d, .btn.r, .lnk). */
export function Button({ title, onPress, variant = "primary", size = "md", icon, loading, disabled, style, testID }: Props) {
  const isDisabled = disabled || loading;
  const v = VARIANT[variant];
  const fg = isDisabled && variant !== "link" ? colors.disabledText : v.fg;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        size === "sm" && styles.sm,
        variant === "link" ? styles.link : { backgroundColor: v.bg, borderColor: v.border, borderWidth: v.border ? 1 : 0 },
        isDisabled && variant !== "link" && styles.disabled,
        pressed && !isDisabled && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={18} color={fg} /> : null}
          <AppText
            style={{ color: fg, fontFamily: fonts.bold, fontSize: variant === "link" ? 13 : 14 }}
            numberOfLines={1}
          >
            {title}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const VARIANT: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.teal, fg: colors.ink },
  tonal: { bg: colors.tealSoft, fg: colors.tealDeep },
  outline: { bg: colors.white, fg: colors.ink, border: colors.ink },
  dark: { bg: colors.dark, fg: colors.white },
  danger: { bg: colors.white, fg: colors.danger, border: colors.dangerBorderSoft },
  link: { bg: "transparent", fg: colors.link },
};

const styles = StyleSheet.create({
  base: {
    height: 44,
    borderRadius: radius.pill,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  sm: { height: 40 },
  link: { height: 36, paddingHorizontal: 0, alignSelf: "flex-start" },
  disabled: { backgroundColor: colors.disabledBg, borderColor: "transparent" },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
});
