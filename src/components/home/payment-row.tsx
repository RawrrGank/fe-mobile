import { StyleSheet, View } from "react-native";

import type { Payment, PaymentSource, PaymentStatus } from "@/types";
import { AppText, Icon } from "@/components/ui";
import { rupiah, timeHM } from "@/lib/format";
import { useMock } from "@/services/http";
import { colors } from "@/theme";

export const SOURCE_LABEL: Record<PaymentSource, string> = {
  STATIC_QR: "QRIS Statis",
  DYNAMIC_MANUAL: "QR Dinamis",
  POS: "QR Dinamis · Katalog",
};

const STATUS: Record<PaymentStatus, { text: string; color: string }> = {
  SUCCESS: { text: "Berhasil", color: colors.success },
  EXPIRED: { text: "Kedaluwarsa", color: colors.danger },
  CANCELLED: { text: "Dibatalkan", color: colors.subtle },
};

/** One line in "Transaksi terakhir" (prototype trxRowM). */
export function PaymentRow({ p }: { p: Payment }) {
  const ok = p.status === "SUCCESS";
  const st = STATUS[p.status];
  // prototype trxRowM: issuer when paid, otherwise "QR Dinamis"
  const title = ok && p.payer ? p.payer.issuer : useMock ? "QR Dinamis" : SOURCE_LABEL[p.source];
  const sub = [timeHM(p.createdAt), SOURCE_LABEL[p.source], ok && p.payer ? p.payer.name : null].filter(Boolean).join(" · ");

  return (
    <View style={styles.row} accessible accessibilityLabel={`${title}, ${rupiah(p.amount)}, ${st.text}`}>
      <View style={styles.av}>
        <Icon name={p.source === "POS" ? "grid" : "qr"} size={18} color={colors.tealDark} />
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
          {rupiah(p.amount)}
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
