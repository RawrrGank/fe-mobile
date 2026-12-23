import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { statusLabel, type Status } from "@/services/payments";
import { colors, fonts } from "@/theme";

/** Warna status (template-ui): menunggu = warning, berhasil = success, gagal = danger, lainnya netral. */
export const statusColor: Record<Status, string> = {
  PENDING: colors.warning,
  SUCCESS: colors.success,
  EXPIRED: colors.danger,
  CANCELLED: colors.muted,
  NEEDS_REVIEW: colors.warning,
  FAILED: colors.danger,
};

/** Titik berwarna + teks status, tidak mengandalkan warna saja. */
export function StatusText({ status, label }: { status: Status; label?: string }) {
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: statusColor[status] }]} />
      <AppText variant="caption" color={statusColor[status]} style={{ fontFamily: fonts.semibold }}>{label ?? statusLabel[status]}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
