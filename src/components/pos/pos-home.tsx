import { router, useFocusEffect, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText, Button, Icon } from "@/components/ui";
import { wibRange } from "@/lib/date-range";
import { rupiah, timeHM } from "@/lib/format";
import { cashiers as cashierService, type Cashier } from "@/services/cashiers";
import { orders } from "@/services/orders";
import { pos, type LowStock } from "@/services/pos";
import { reports } from "@/services/reports";
import { useOutletStore } from "@/store/outlet-store";
import { colors, fonts } from "@/theme";

type Today = { net: number; count: number; lastAt?: string };
type Data = { today?: Today; low: LowStock[]; cashiers: Cashier[]; categories?: number; products?: number };
type Attention = { key: string; dot: string; title: string; sub: string; subColor: string; action: string; open: () => void; act: () => void };

const MAX_ATTENTION = 3;

/**
 * Beranda POS aktif (Part 4 Arah B): penjualan POS hari ini, "Buka Mode Kasir", panduan dari data saat katalog masih kosong,
 * "Perlu perhatian" (stok habis/menipis + kasir belum pernah login), menu Kelola, dan tautan Nonaktifkan.
 */
export function PosHomeContent({ onDeactivate, busy }: { onDeactivate: () => void; busy: boolean }) {
  const outletId = useOutletStore((state) => state.selectedOutletId);
  const [data, setData] = useState<Data>({ low: [], cashiers: [] });

  useFocusEffect(useCallback(() => {
    let alive = true;
    const { dateFrom, dateTo } = wibRange("today");
    // Each source is optional: a failed one only hides its part of the screen.
    void Promise.allSettled([
      reports.sales(dateFrom, dateTo, null),
      orders.list({ page: 1, dateFrom, dateTo, status: "PAID" }),
      pos.lowStock(outletId ?? undefined),
      cashierService.list(),
      pos.categories(outletId ?? undefined),
      pos.products({ page: 1, size: 1, outletId: outletId ?? undefined }),
    ]).then(([sales, paid, low, cashierList, categories, products]) => {
      if (!alive) return;
      setData({
        today: sales.status === "fulfilled" ? {
          net: sales.value.netSales ?? 0,
          count: sales.value.transactionCount ?? 0,
          lastAt: paid.status === "fulfilled" ? paid.value.data[0]?.createdAt : undefined,
        } : undefined,
        low: low.status === "fulfilled" ? low.value : [],
        cashiers: cashierList.status === "fulfilled" ? cashierList.value : [],
        categories: categories.status === "fulfilled" ? categories.value.length : undefined,
        products: products.status === "fulfilled" ? products.value.meta.total : undefined,
      });
    });
    return () => { alive = false; };
  }, [outletId]));

  const showGuide = data.categories === 0 || data.products === 0;
  const neverLogged = data.cashiers.filter((cashier) => cashier.active && !cashier.lastLoginAt);
  const attention: Attention[] = [
    ...data.low.map((item) => {
      const empty = item.stockCurrent <= 0;
      return {
        key: `p-${item.productId}:${item.outlet?.id ?? ""}`,
        dot: empty ? colors.danger : colors.warning,
        title: item.name,
        sub: [item.outlet?.name, empty ? "Stok habis" : `Sisa ${item.stockCurrent}`, !empty && item.minStockThreshold != null ? `batas ${item.minStockThreshold}` : null].filter(Boolean).join(" · "),
        subColor: empty ? colors.danger : colors.warning,
        action: "+ Stok",
        open: () => router.push({ pathname: "/pos/products/[id]", params: { id: item.productId, outletId: item.outlet?.id ?? outletId ?? undefined } }),
        act: () => router.push({ pathname: "/pos/products/[id]", params: { id: item.productId, outletId: item.outlet?.id ?? outletId ?? undefined, stock: "in" } }),
      };
    }),
    ...neverLogged.map((cashier) => ({
      key: `k-${cashier.id}`,
      dot: colors.borderStrong,
      title: cashier.name,
      sub: `Belum pernah login${cashier.outlet?.name ? ` · ${cashier.outlet.name}` : ""}`,
      subColor: colors.muted,
      action: "Lihat",
      open: () => router.push({ pathname: "/pos/cashiers/[id]", params: { id: cashier.id } }),
      act: () => router.push({ pathname: "/pos/cashiers/[id]", params: { id: cashier.id } }),
    })),
  ];

  const today = data.today;
  const todayLine = !today ? "Belum bisa dimuat" : today.count === 0 ? "Belum ada transaksi"
    : `${today.count} transaksi${today.lastAt ? ` · terakhir ${timeHM(today.lastAt)} WIB` : ""}`;

  return (
    <View>
      <View style={{ paddingTop: 6, paddingBottom: 4 }}>
        <AppText variant="small" color={colors.muted}>Penjualan POS hari ini · semua outlet</AppText>
        <AppText style={{ fontFamily: fonts.extrabold, fontSize: 28, lineHeight: 36 }}>{today ? rupiah(today.net) : "—"}</AppText>
        <AppText variant="small" color={colors.muted}>{todayLine}</AppText>
      </View>

      <Pressable onPress={() => router.push("/kasir")} accessibilityRole="button" accessibilityLabel="Buka Mode Kasir, jualan dari katalog di perangkat ini"
        style={({ pressed }) => [styles.kasirRow, pressed && { backgroundColor: colors.surface }]} testID="menu-kasir">
        <Icon name="cash" size={24} color={colors.tealDeep} />
        <View style={{ flex: 1 }}>
          <AppText style={{ fontFamily: fonts.bold, fontSize: 15 }}>Buka Mode Kasir</AppText>
          <AppText variant="caption" color={colors.muted}>Jualan dari katalog di perangkat ini</AppText>
        </View>
        <Icon name="chev" size={18} color={colors.ink} />
      </Pressable>

      {showGuide ? (
        <>
          <AppText style={styles.overline} color={colors.muted}>MULAI JUALAN</AppText>
          <GuideRow done={!!data.categories} label="Buat kategori" sub={data.categories ? `${data.categories} kategori` : "Misalnya Kopi, Makanan"} href="/pos/categories" />
          <GuideRow done={!!data.products} label="Tambah produk pertama" sub={data.products ? `${data.products} produk` : "Nama, harga, dan stok"} href="/pos/products/form" />
          <GuideRow done={data.cashiers.length > 0} label="Buat akun kasir (opsional)" sub={data.cashiers.length ? `${data.cashiers.length} kasir` : "Lewati jika berjualan sendiri"} href="/pos/cashiers" />
        </>
      ) : (
        <>
          <View style={styles.band} />
          <View style={styles.attnHead}>
            <AppText style={{ flex: 1, fontFamily: fonts.extrabold, fontSize: 16 }}>
              Perlu perhatian
              <AppText style={{ fontFamily: fonts.semibold, fontSize: 16 }} color={colors.muted}>{` · ${attention.length}`}</AppText>
            </AppText>
            {attention.length > MAX_ATTENTION ? (
              <Button title="Lihat semua" variant="link" onPress={() => router.push({ pathname: "/pos/products", params: { filter: "low", lowScope: outletId ? undefined : "all" } })} />
            ) : null}
          </View>
          {attention.slice(0, MAX_ATTENTION).map((item) => (
            <View key={item.key} style={styles.attnRow}>
              <View style={[styles.dot, { backgroundColor: item.dot }]} />
              <Pressable onPress={item.open} accessibilityRole="button" accessibilityLabel={`${item.title}, ${item.sub}`} style={{ flex: 1, minHeight: 52, justifyContent: "center" }}>
                <AppText style={{ fontFamily: fonts.bold, fontSize: 15 }} numberOfLines={1}>{item.title}</AppText>
                <AppText style={{ fontFamily: fonts.semibold, fontSize: 12 }} color={item.subColor}>{item.sub}</AppText>
              </Pressable>
              <Pressable onPress={item.act} accessibilityRole="button" accessibilityLabel={`${item.action} ${item.title}`} hitSlop={6} style={styles.attnAct}>
                <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={colors.tealDeep}>{item.action}</AppText>
              </Pressable>
            </View>
          ))}
          {!attention.length ? (
            <AppText variant="small" color={colors.muted} style={{ paddingVertical: 10 }}>Semua aman. Tidak ada stok menipis atau kasir yang perlu dicek.</AppText>
          ) : null}
          <View style={styles.band} />
        </>
      )}

      <AppText style={styles.overline} color={colors.muted}>KELOLA</AppText>
      <MenuRow label="Produk & Stok" href="/pos/products" testID="menu-products" />
      <MenuRow label="Kategori" href="/pos/categories" />
      <MenuRow label="Akun Kasir" href="/pos/cashiers" testID="menu-cashiers" />
      <MenuRow label="Laporan" sub="Uang masuk, penjualan, dan transaksi semua kasir" href="/reports?tab=sales" testID="menu-sales" />

      <Pressable onPress={onDeactivate} disabled={busy} accessibilityRole="button" style={styles.deactivate} testID="btn-pos-deactivate">
        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={busy ? colors.disabledText : colors.danger}>Nonaktifkan Kasir (POS)</AppText>
      </Pressable>
    </View>
  );
}

function GuideRow({ done, label, sub, href }: { done: boolean; label: string; sub: string; href: Href }) {
  return (
    <Pressable onPress={() => router.push(href)} accessibilityRole="button" accessibilityLabel={`${label}. ${sub}`} accessibilityState={{ checked: done }}
      style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: colors.surface }]}>
      <View style={[styles.check, done ? styles.checkOn : styles.checkOff]}>
        {done ? <Icon name="check" size={12} color={colors.white} strokeWidth={3.5} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 15 }}>{label}</AppText>
        <AppText variant="caption" color={colors.muted}>{sub}</AppText>
      </View>
      <Icon name="chev" size={18} color={colors.ink} />
    </Pressable>
  );
}

function MenuRow({ label, sub, href, testID }: { label: string; sub?: string; href: Href; testID?: string }) {
  return (
    <Pressable onPress={() => router.push(href)} accessibilityRole="button" testID={testID}
      style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: colors.surface }]}>
      <View style={{ flex: 1 }}>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 15 }}>{label}</AppText>
        {sub ? <AppText variant="caption" color={colors.muted}>{sub}</AppText> : null}
      </View>
      <Icon name="chev" size={18} color={colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kasirRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingVertical: 8, marginTop: 8, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.divider },
  overline: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.5, paddingTop: 18, paddingBottom: 2 },
  band: { height: 8, marginHorizontal: -16, marginTop: 16, backgroundColor: colors.surface },
  attnHead: { flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 16, paddingBottom: 4, minHeight: 44 },
  attnRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, borderBottomWidth: 1, borderBottomColor: colors.divider },
  attnAct: { minHeight: 44, justifyContent: "center", paddingLeft: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  menuRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.divider },
  deactivate: { alignSelf: "center", minHeight: 44, justifyContent: "center", paddingHorizontal: 12, marginTop: 18 },
  check: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  checkOn: { backgroundColor: colors.tealDeep },
  checkOff: { borderWidth: 2, borderColor: colors.borderStrong },
});
