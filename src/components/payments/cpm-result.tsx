import { Pressable, StyleSheet, View } from "react-native";

import { AppText, FlatRow, Icon, type IconName } from "@/components/ui";
import { useCopy } from "@/hooks/use-copy";
import { dateTime, rupiah } from "@/lib/format";
import type { PaymentDetail, Status } from "@/services/payments";
import { colors } from "@/theme";

import { statusColor } from "./status-text";

const HEAD: Record<Status, { icon: IconName; bg: string; title: string }> = {
  PENDING: { icon: "clock", bg: colors.warningBg, title: "Menunggu konfirmasi" },
  SUCCESS: { icon: "check", bg: colors.successBg, title: "Pembayaran berhasil" },
  EXPIRED: { icon: "x", bg: colors.dangerBg, title: "Pembayaran kedaluwarsa" },
  CANCELLED: { icon: "x", bg: colors.surface, title: "Pembayaran dibatalkan" },
  NEEDS_REVIEW: { icon: "clock", bg: colors.warningBg, title: "Dalam pemeriksaan" },
  FAILED: { icon: "x", bg: colors.dangerBg, title: "Pembayaran gagal" },
};

/** Hasil QRIS CPM; tampilannya mengikuti layar "Pembayaran berhasil" QRIS Dinamis. */
export function CpmResult({ item }: { item: PaymentDetail }) {
  const { copied, copy } = useCopy();
  const { icon, bg, title } = HEAD[item.status];
  const color = statusColor[item.status];
  const reference = item.referenceNo ?? item.partnerReferenceNo ?? item.id;
  return (
    <>
      <View style={styles.head}>
        <View style={[styles.mark, { backgroundColor: bg }]}><Icon name={icon} size={40} color={color} /></View>
        <AppText variant="h2" color={color} center accessibilityLiveRegion="polite">{title}</AppText>
        <AppText variant="amount" style={styles.amount}>{rupiah(item.amount)}</AppText>
      </View>
      <View>
        {item.outlet ? <FlatRow icon="store" title="Outlet" subtitle={item.outlet.name} /> : null}
        <FlatRow icon="clock" title="Waktu" subtitle={dateTime(item.completedAt ?? item.createdAt)} />
        <FlatRow icon="scan" title="Metode" subtitle="QRIS · Pindai QR pelanggan" />
        <FlatRow icon="receipt" title="Nomor referensi" subtitle={reference} bottomBorder={false} right={
          <Pressable style={styles.copy} onPress={() => copy("ref", reference)} accessibilityRole="button"
            accessibilityLabel={copied ? "Nomor referensi disalin" : "Salin nomor referensi"} testID="btn-cpm-copy-ref">
            <Icon name={copied ? "check" : "copy"} size={18} color={colors.tealDeep} />
          </Pressable>
        } />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: "center", gap: 8, paddingVertical: 16 },
  mark: { width: 84, height: 84, borderRadius: 42, alignItems: "center", justifyContent: "center" },
  amount: { fontSize: 34, lineHeight: 42 },
  copy: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
});
