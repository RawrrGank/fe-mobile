import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet } from "react-native";

import { AppText, BottomSheet, FlatRow } from "@/components/ui";
import { dateTime, rupiah } from "@/lib/format";
import type { SettlementDetail } from "@/services/settlements";
import { supportTicketsEnabled } from "@/services/support";
import { colors, fonts } from "@/theme";

import { MerchantCareContacts } from "./merchant-care-contacts";

/** Data untuk melacak pencairan. Sengaja tanpa nomor rekening dan nama pemiliknya, seperti ringkasan transaksi. */
export const settlementSummary = (item: SettlementDetail) => [
  `ID settlement: ${item.id}`,
  item.outlet ? `Outlet: ${item.outlet.name}` : null,
  `Jadwal: ${dateTime(item.periodEnd)}`,
  `Nominal bersih: ${rupiah(item.netAmount)}`,
  "Status: Gagal dicairkan",
  item.failureReason ? `Alasan: ${item.failureReason}` : null,
].filter(Boolean).join("\n");

/** "Hubungi Merchant Care" di settlement gagal: selalu ada kontak yang bisa dipakai, dengan atau tanpa fitur pengaduan. */
export function SettlementHelp({ item }: { item: SettlementDetail }) {
  const [visible, setVisible] = useState(false);
  const report = () => {
    setVisible(false);
    router.push({ pathname: "/help/new", params: {
      category: "SETTLEMENT", description: `Settlement gagal, ID ${item.id}${item.outlet ? `, outlet ${item.outlet.name}` : ""}. `,
    } });
  };
  return (
    <>
      <Pressable accessibilityRole="button" style={styles.link} onPress={() => setVisible(true)} testID="btn-settlement-care">
        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={colors.link}>Hubungi Merchant Care</AppText>
      </Pressable>
      <BottomSheet visible={visible} onClose={() => setVisible(false)} title="Hubungi Merchant Care">
        {supportTicketsEnabled ? (
          <FlatRow icon="edit" title="Buat pengaduan" subtitle="Data settlement ini ikut terisi" chevron onPress={report} testID="care-ticket" />
        ) : null}
        <MerchantCareContacts subject={`Settlement gagal ${item.id}`} summary={settlementSummary(item)} />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
});
