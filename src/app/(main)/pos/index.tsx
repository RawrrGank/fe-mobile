import { router } from "expo-router";
import { useRef, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { usePosModuleWrites } from "@/hooks/use-mutations";
import { PosHomeContent } from "@/components/pos/pos-home";
import { AppText, Button, Hero, Icon, Screen, type IconName } from "@/components/ui";
import { errorMessage } from "@/lib/errors";
import { setPosActive, usePos } from "@/store/pos-store";
import { colors, fonts } from "@/theme";

const BENEFITS: [IconName, string, string][] = [
  ["grid", "Checkout dari katalog", "Pilih produk, total terhitung otomatis. Bayar tunai atau QRIS."],
  ["box", "Stok berkurang otomatis", "Setiap penjualan lunas mengurangi stok dan tercatat di riwayat."],
  ["users", "Akun kasir", "Karyawan login dengan username sendiri, tanpa akses ke menu pemilik."],
  ["chart", "Laporan penjualan", "Penjualan kotor, bersih, refund, dan rincian per kasir."],
];

/** Kasir (POS): aktivasi, Beranda POS (Part 4 Arah B), dan penonaktifan (FEAT-01–04, HOME-03). */
export default function PosHome() {
  const active = usePos((s) => s.active);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);

  const writes = usePosModuleWrites();

  const run = async (action: () => Promise<void>, title: string) => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      await action();
    } catch (error) {
      Alert.alert(title, errorMessage(error));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  const activate = () =>
    run(async () => {
      const result = await writes.activate();
      setPosActive(result.posActive !== false);
    }, "Gagal mengaktifkan Kasir (POS)");

  const deactivate = () =>
    Alert.alert(
      "Nonaktifkan Kasir (POS)?",
      "Mode Kasir dan login kasir berhenti; semua akun kasir dinonaktifkan dan sesinya dicabut. Produk, stok, dan riwayat transaksi tetap tersimpan dan kembali saat diaktifkan lagi.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Nonaktifkan",
          style: "destructive",
          onPress: () =>
            void run(async () => {
              const result = await writes.deactivate();
              setPosActive(!!result.posActive);
            }, "Tidak bisa menonaktifkan"),
        },
      ],
    );

  const back = () => (router.canGoBack() ? router.back() : router.replace("/home"));

  if (!active) {
    return (
      <Screen
        title="Kasir (POS)"
        back={back}
        footer={<>
          <Button title="Aktifkan Kasir (POS)" loading={busy} onPress={() => void activate()} testID="btn-pos-activate" />
          <AppText variant="caption" color={colors.muted} center>Bisa dinonaktifkan kapan saja dari menu ini.</AppText>
        </>}
      >
        <View style={{ alignItems: "center", gap: 10, paddingTop: 8 }}>
          <Hero icon="grid" />
          <AppText variant="h1" center>Jualan lebih rapi dengan katalog produk</AppText>
          <AppText variant="small" color={colors.muted} center>Gratis untuk semua merchant wondr. Aktif seketika, tanpa verifikasi ulang.</AppText>
        </View>
        <View style={{ gap: 12 }}>
          {BENEFITS.map(([icon, title, body]) => (
            <View key={title} style={styles.benefit}>
              <View style={styles.av}><Icon name={icon} size={18} color={colors.tealDark} /></View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{title}</AppText>
                <AppText variant="caption" color={colors.muted}>{body}</AppText>
              </View>
            </View>
          ))}
        </View>
      </Screen>
    );
  }

  return (
    <Screen title="Kasir (POS)" back={back} contentStyle={{ gap: 0 }}>
      <PosHomeContent onDeactivate={deactivate} busy={busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  benefit: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  av: { width: 38, height: 38, borderRadius: 11, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
});
