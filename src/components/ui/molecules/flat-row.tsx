import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { colors, fonts } from "@/theme";

import { AppText } from "../atoms/app-text";
import { Icon, type IconName } from "../atoms/icon";

/**
 * Baris datar (template-ui): ikon atau titik status, judul, keterangan, tautan/chevron,
 * dipisah garis tipis. Pengganti banner dan kartu kotak untuk aksi dan info sekunder.
 */
export function FlatRow({
  icon,
  iconColor = colors.tealDeep,
  dot,
  title,
  subtitle,
  link,
  right,
  chevron = false,
  onPress,
  disabled,
  topBorder,
  bottomBorder = true,
  danger,
  tone,
  testID,
}: {
  icon?: IconName;
  iconColor?: string;
  /** titik status berwarna di kiri (menggantikan ikon) */
  dot?: string;
  title: string;
  subtitle?: string;
  /** tautan teks di kanan, mis. "Aktifkan" atau "Lihat semua" */
  link?: string;
  right?: ReactNode;
  chevron?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  topBorder?: boolean;
  bottomBorder?: boolean;
  /** red title, e.g. "Keluar" */
  danger?: boolean;
  /** alert: status yang butuh tindakan (latar kuning); quiet: info sekunder */
  tone?: "alert" | "quiet";
  testID?: string;
}) {
  const body = (
    <>
      {dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : icon ? <Icon name={icon} size={20} color={disabled ? colors.disabledText : tone === "quiet" ? colors.muted : iconColor} /> : null}
      <View style={{ flex: 1, gap: 1 }}>
        <AppText style={{ fontFamily: tone === "quiet" ? fonts.semibold : fonts.bold, fontSize: 14 }} color={disabled ? colors.disabledText : danger ? colors.danger : colors.ink}>{title}</AppText>
        {subtitle ? <AppText variant="caption" color={disabled ? colors.disabledText : colors.muted}>{subtitle}</AppText> : null}
      </View>
      {link ? <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.tealDeep}>{link}</AppText> : null}
      {right}
      {chevron ? <Icon name="chev" size={18} color={disabled ? colors.disabledText : colors.muted} /> : null}
    </>
  );
  const style = [styles.row, topBorder && styles.top, !bottomBorder && { borderBottomWidth: 0 }, tone === "alert" && styles.alert];
  if (!onPress) return <View style={style} testID={testID}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityLabel={[title, subtitle, link].filter(Boolean).join(", ")}
      testID={testID}
      style={({ pressed }) => [style, pressed && { backgroundColor: colors.surface }]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
  top: { borderTopWidth: 1, borderTopColor: colors.divider },
  alert: { backgroundColor: colors.warningBg, borderRadius: 12, paddingHorizontal: 10, marginVertical: 4, borderBottomWidth: 0 },
  dot: { width: 10, height: 10, borderRadius: 5, marginHorizontal: 5 },
});
