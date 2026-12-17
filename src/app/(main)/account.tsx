import { router } from "expo-router";
import { useCallback } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { AppText, Badge, Card, InfoRow, ListItem, Screen } from "@/components/ui";
import { useLogout } from "@/hooks/use-logout";
import { useOutlets } from "@/hooks/use-outlets";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { account } from "@/services/account";
import { auth } from "@/services/auth";
import { usePos } from "@/store/pos-store";
import { useSession, withSession } from "@/store/session-store";
import { colors, fonts } from "@/theme";

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");

/** Akun pemilik — prototype `M.akun` (AUTH-10). */
export default function Account() {
  const user = useSession((s) => s.user);
  const posActive = usePos((s) => s.active);
  const logout = useLogout();
  const loadMe = useCallback(() => withSession((token) => auth.me(token)), []);
  const me = usePaymentRequest(loadMe);
  const { value: outlets } = useOutlets();
  const merchant = usePaymentRequest(account.merchant);
  const name = me.value?.name ?? user?.fullName ?? "";

  const confirmLogout = (all: boolean) =>
    Alert.alert(
      all ? "Keluar dari semua perangkat?" : "Keluar dari akun?",
      all ? "Semua sesi aktif akunmu akan dicabut, termasuk di perangkat ini." : "Kamu perlu masuk lagi untuk membuka aplikasi.",
      [
        { text: "Batal", style: "cancel" },
        { text: "Keluar", style: "destructive", onPress: () => void logout(all) },
      ],
    );

  return (
    <Screen title="Akun" back={() => (router.canGoBack() ? router.back() : router.replace("/home"))}>
      <View style={styles.prof}>
        <View style={styles.avatar}>
          <AppText style={{ fontFamily: fonts.bold, fontSize: 18 }} color={colors.tealDeep}>{initials(name)}</AppText>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="title">{name}</AppText>
          <AppText variant="caption" color={colors.muted}>
            Pemilik{merchant.value ? ` · ${merchant.value.businessName}` : ""}
          </AppText>
          {me.value?.email ?? user?.email ? <AppText variant="caption" color={colors.muted}>{me.value?.email ?? user?.email}</AppText> : null}
        </View>
      </View>

      {merchant.value ? (
        <Card>
          <InfoRow label="Status merchant" value={<Badge label={merchant.value.status === "ACTIVE" ? "Aktif" : "Ditangguhkan"} tone={merchant.value.status === "ACTIVE" ? "ok" : "err"} />} />
          {merchant.value.merchantCode ? <InfoRow label="Kode merchant" value={merchant.value.merchantCode} /> : null}
          {merchant.value.mid ? <InfoRow label="MID" value={merchant.value.mid} /> : null}
          <InfoRow label="Kota" value={merchant.value.city ?? "—"} last />
        </Card>
      ) : merchant.error ? (
        <AppText variant="caption" color={colors.muted}>Profil bisnis belum tersedia: {merchant.error}</AppText>
      ) : null}

      <View>
        <ListItem
          icon="grid"
          title="Kasir (POS)"
          subtitle={posActive ? "Produk, stok, akun kasir, dan laporan" : "Jualan dari katalog produk"}
          right={<Badge label={posActive ? "Aktif" : "Nonaktif"} tone={posActive ? "ok" : "mut"} />}
          onPress={() => router.push("/pos")}
          testID="menu-pos"
        />
        <ListItem icon="store" title="Outlet" subtitle={outlets ? `${outlets.length} outlet` : undefined}
          onPress={() => router.push("/outlets")} />
        {outlets?.map((outlet) => <ListItem key={outlet.id} icon="qr" title={outlet.name}
          subtitle={`NMID ${outlet.nmid ?? "—"} · ${outlet.settlementAccount?.accountNumberMasked ?? "—"}`}
          onPress={() => router.push({ pathname: "/outlets/[id]", params: { id: outlet.id } })} />)}
        {posActive ? <ListItem icon="box" title="Produk & Stok" onPress={() => router.push("/pos/products")} /> : null}
        <ListItem icon="bell" title="Notifikasi pembayaran" subtitle="Banner, suara, dan tes notifikasi"
          onPress={() => router.push("/payment-voice")} testID="menu-payment-voice" />
        <ListItem icon="lock" title="Ubah password" onPress={() => router.push("/change-password")} />
        <ListItem
          icon="help"
          title="Bantuan"
          subtitle="Pusat bantuan & Merchant Care"
          // TODO(PM): tautan pusat bantuan dan kontak Merchant Care belum ditetapkan.
          onPress={() => Alert.alert("Bantuan", "Pusat bantuan belum tersedia di aplikasi. Hubungi Merchant Care melalui kanal resmi BNI.")}
        />
        <ListItem icon="out" title="Keluar" onPress={() => confirmLogout(false)} />
        <ListItem icon="shield" title="Keluar dari semua perangkat" muted onPress={() => confirmLogout(true)} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  prof: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.tealSoft, alignItems: "center", justifyContent: "center" },
});
