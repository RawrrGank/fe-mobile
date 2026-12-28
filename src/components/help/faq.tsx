import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText, Icon } from "@/components/ui";
import { NEEDS_REVIEW_TEXT } from "@/services/payments";
import { colors, fonts } from "@/theme";

/** Hanya memuat perilaku aplikasi yang sudah berlaku; jangan menulis janji waktu layanan sebelum ditetapkan PM. */
const FAQ: { question: string; answer: string }[] = [
  {
    question: "Pelanggan sudah bayar, tetapi transaksinya tidak ada",
    answer: "Cari nominalnya di Riwayat Transaksi, lalu periksa juga status Dalam pemeriksaan. Jangan minta pelanggan membayar ulang sebelum keduanya dicek.",
  },
  { question: "Apa arti Dalam pemeriksaan?", answer: NEEDS_REVIEW_TEXT },
  {
    question: "Kapan dana masuk ke rekening?",
    answer: "Pencairan berjalan pukul 08.00, 11.00, 14.00, 17.00, dan 20.00 WIB. Hasilnya bisa dilihat di Jadwal settlement.",
  },
  {
    question: "Settlement gagal, apakah dana hilang?",
    answer: "Tidak. Ganti rekening outlet dari detail settlement yang gagal, lalu dananya ikut settlement berikutnya.",
  },
  {
    question: "Bagaimana mengembalikan uang pelanggan?",
    answer: "Buka pesanannya di Riwayat pada Mode Kasir, lalu pilih refund, paling lambat 7 hari kalender. Untuk QRIS, aplikasi hanya mencatat refund. Uangnya kamu kembalikan sendiri ke pelanggan.",
  },
  { question: "Kasir lupa password", answer: "Buka Kasir (POS), pilih akun kasirnya, lalu atur ulang password." },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <View>
      {FAQ.map(({ question, answer }, index) => {
        const expanded = open === index;
        return (
          <View key={question} style={styles.item}>
            <Pressable onPress={() => setOpen(expanded ? null : index)} style={styles.head}
              accessibilityRole="button" accessibilityState={{ expanded }} testID={`faq-${index}`}>
              <AppText style={{ flex: 1, fontFamily: fonts.bold, fontSize: 14 }}>{question}</AppText>
              <View style={{ transform: [{ rotate: expanded ? "180deg" : "0deg" }] }}><Icon name="down" size={16} color={colors.muted} /></View>
            </Pressable>
            {expanded ? <AppText variant="small" color={colors.muted} style={{ paddingBottom: 12 }}>{answer}</AppText> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  head: { minHeight: 52, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 12 },
});
