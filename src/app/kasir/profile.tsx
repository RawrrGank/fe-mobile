import { router } from "expo-router";
import { Alert, StyleSheet, View } from "react-native";

import { AppText, ListItem, Notice, Screen } from "@/components/ui";
import { useLogout } from "@/hooks/use-logout";
import { isCashier, useSession } from "@/store/session-store";
import { colors, fonts } from "@/theme";

/** Profil kasir — prototype `M.kakun` (AUTH-11, POS-16). */
export default function KasirProfile() {
  const user = useSession((s) => s.user);
  const logout = useLogout();
  const cashier = isCashier(user);
  const name = user?.fullName ?? "";
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");

  return (
    <Screen title="Profil" back={() => (router.canGoBack() ? router.back() : router.replace("/kasir"))}>
      <View style={styles.prof}>
        <View style={styles.avatar}>
          <AppText style={{ fontFamily: fonts.bold, fontSize: 18 }} color={colors.tealDeep}>{initials}</AppText>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="title">{name}</AppText>
          <AppText variant="caption" color={colors.muted}>{cashier ? "Kasir" : "Pemilik · Mode Kasir"}</AppText>
          {user?.username ? <AppText variant="caption" color={colors.muted}>Username: {user.username}</AppText> : null}
        </View>
      </View>
      <View>
        {!cashier ? <ListItem icon="store" title="Kembali ke beranda pemilik" onPress={() => router.replace("/home")} /> : null}
        <ListItem icon="bell" title="Notifikasi pembayaran" subtitle="Banner, suara, dan tes notifikasi"
          onPress={() => router.push("/payment-voice")} testID="menu-payment-voice" />
        <ListItem icon="lock" title="Ubah password" onPress={() => router.push("/change-password")} />
        <ListItem
          icon="help"
          title="Bantuan"
          subtitle={cashier ? "Hubungi pemilik usaha" : undefined}
          onPress={() => Alert.alert("Bantuan", cashier ? "Lupa password atau akun bermasalah? Minta pemilik usaha mengatur ulang akunmu." : "Pusat bantuan belum tersedia di aplikasi.")}
        />
        <ListItem icon="out" title="Keluar" onPress={() => void logout()} testID="btn-profile-logout" />
      </View>
      {cashier ? (
        <Notice tone="info" icon="info">
          Akun kasir hanya untuk checkout dan melihat transaksi milikmu. Produk, stok, dan laporan dikelola pemilik usaha. Order QRIS yang menunggu pembayaran tetap bisa dibuka lagi setelah keluar.
        </Notice>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  prof: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.tealSoft, alignItems: "center", justifyContent: "center" },
});
