import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { AppText, Badge, Button, Hero, Icon, ListItem, Notice, Screen, type IconName } from "@/components/ui";
import { errorMessage } from "@/lib/errors";
import { pos } from "@/services/pos";
import { setPosActive, usePos } from "@/store/pos-store";
import { colors, fonts, radius } from "@/theme";

const BENEFITS: [IconName, string, string][] = [
  ["grid", "Checkout dari katalog", "Pilih produk, total terhitung otomatis. Bayar tunai atau QRIS."],
  ["box", "Stok berkurang otomatis", "Setiap penjualan lunas mengurangi stok dan tercatat di riwayat."],
  ["users", "Akun kasir", "Karyawan login dengan username sendiri, tanpa akses ke menu pemilik."],
  ["chart", "Laporan penjualan", "Penjualan kotor, bersih, refund, dan rincian per kasir."],
];

/** Kasir (POS) — prototype `M.pos`: aktivasi, menu POS, dan penonaktifan (FEAT-01–04, HOME-03). */
export default function PosHome() {
  const active = usePos((s) => s.active);
  const [busy, setBusy] = useState(false);
  const [guide, setGuide] = useState(false);
  const [lowStock, setLowStock] = useState<number>();
  const locked = useRef(false);

  useFocusEffect(useCallback(() => {
    if (!active) return;
    let alive = true;
    pos.lowStock().then((items) => alive && setLowStock(items.length)).catch(() => alive && setLowStock(undefined));
    return () => { alive = false; };
  }, [active]));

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
      const result = await pos.activate();
      setPosActive(result.posActive !== false);
      setGuide(true);
    }, "Gagal mengaktifkan Kasir (POS)");

  const deactivate = () =>
    Alert.alert(
      "Nonaktifkan Kasir (POS)?",
      "Menu POS akan hilang, semua akun kasir dinonaktifkan, dan sesi kasir dicabut. Data produk dan penjualan tetap tersimpan.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Nonaktifkan",
          style: "destructive",
          onPress: () =>
            void run(async () => {
              const result = await pos.deactivate();
              setPosActive(!!result.posActive);
              setGuide(false);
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
    <Screen title="Kasir (POS)" back={back}>
      <Notice tone="ok" icon="check">Kasir (POS) sudah aktif</Notice>

      {guide ? (
        // FEAT-04: panduan singkat, boleh dilewati.
        <View style={styles.guide}>
          <AppText variant="h2">Mulai dalam 3 langkah</AppText>
          {([
            ["1", "Buat kategori", "/pos/categories"],
            ["2", "Tambah produk pertama", "/pos/products/form"],
            ["3", "Buat akun kasir (opsional)", "/pos/cashiers"],
          ] as const).map(([n, label, href]) => (
            <ListItem key={n} title={`${n}. ${label}`} onPress={() => router.push(href)} />
          ))}
          <Button title="Lewati panduan" variant="link" onPress={() => setGuide(false)} />
        </View>
      ) : null}

      <View>
        <ListItem icon="grid" title="Mode Kasir" subtitle="Checkout tunai atau QRIS dari katalog" onPress={() => router.push("/kasir")} testID="menu-kasir" />
        <ListItem icon="box" title="Produk & Stok" subtitle="Daftar produk, foto, stok masuk, dan koreksi" onPress={() => router.push("/pos/products")}
          right={lowStock ? <Badge label={`${lowStock} menipis`} tone="warn" /> : undefined} testID="menu-products" />
        <ListItem icon="tag" title="Kategori" onPress={() => router.push("/pos/categories")} />
        <ListItem icon="users" title="Akun Kasir" subtitle="Buat akun, reset password, riwayat login" onPress={() => router.push("/pos/cashiers")} testID="menu-cashiers" />
        <ListItem icon="receipt" title="Transaksi POS" subtitle="Order semua kasir dan refund" onPress={() => router.push("/pos/orders")} testID="menu-orders" />
        <ListItem icon="chart" title="Laporan Penjualan" subtitle="Kotor, bersih, refund, dan per kasir" onPress={() => router.push("/pos/reports")} testID="menu-reports" />
      </View>

      <View style={{ flex: 1 }} />
      <Button title="Nonaktifkan Kasir (POS)" variant="danger" loading={busy} onPress={deactivate} testID="btn-pos-deactivate" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  benefit: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  av: { width: 38, height: 38, borderRadius: 11, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  guide: { borderWidth: 1, borderColor: colors.promoBorder, backgroundColor: colors.promoBg, borderRadius: radius.lg, padding: 14, gap: 4 },
});
