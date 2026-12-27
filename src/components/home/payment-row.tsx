import { StyleSheet, View } from "react-native";

import { useMoney } from "@/hooks/use-money";
import type { Payment, PaymentSource, PaymentStatus } from "@/types";
import { AppText, Icon } from "@/components/ui";
import { dateShort, timeWib, wibDay } from "@/lib/format";
import { colors } from "@/theme";

const SOURCE_LABEL: Record<PaymentSource, string> = {
  STATIC_QR: "QRIS Statis",
  DYNAMIC_MANUAL: "Terima Pembayaran",
  POS: "Kasir (POS)",
};

const STATUS: Record<PaymentStatus, { text: string; color: string }> = {
  SUCCESS: { text: "Berhasil", color: colors.success },
  EXPIRED: { text: "Kedaluwarsa", color: colors.danger },
  CANCELLED: { text: "Dibatalkan", color: colors.subtle },
};

/** One line in "Transaksi terakhir" (prototype trxRowM). */
export function PaymentRow({ payment, fallbackTitle }: { payment: Payment; fallbackTitle?: string }) {
  const money = useMoney();
  const ok = payment.status === "SUCCESS";
  const st = STATUS[payment.status];
  // prototype trxRowM: issuer when paid, otherwise the source label
  const title = ok && payment.payer ? payment.payer.issuer : (fallbackTitle ?? SOURCE_LABEL[payment.source]);
  const at = payment.paidAt ?? payment.createdAt;
  // Tanpa tanggal, transaksi kemarin terbaca seperti transaksi hari ini.
  const day = wibDay(new Date(at)) === wibDay(new Date()) ? null : dateShort(at);
  const sub = [day, timeWib(at), payment.outlet?.name ?? "—", SOURCE_LABEL[payment.source], ok && payment.payer ? payment.payer.name : null].filter(Boolean).join(" · ");

  return (
    <View style={styles.row} accessible accessibilityLabel={`${title}, ${money(payment.amount)}, ${st.text}`}>
      <View style={styles.av}>
        <Icon name={payment.source === "POS" ? "grid" : "qr"} size={18} color={colors.tealDark} />
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="caption" color={colors.muted} numberOfLines={1}>
          {sub}
        </AppText>
      </View>
      <View style={{ alignItems: "flex-end", gap: 1 }}>
        <AppText
          variant="bodyStrong"
          weight="bold"
          color={ok ? colors.ink : colors.disabledText}
          style={!ok && { textDecorationLine: "line-through" }}
        >
          {money(payment.amount)}
        </AppText>
        <AppText variant="caption" weight="semibold" color={st.color}>
          {st.text}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, alignItems: "center", paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.divider },
  av: { width: 38, height: 38, borderRadius: 11, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
});
