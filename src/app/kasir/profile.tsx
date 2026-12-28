import { router } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";

import { MenuSection, ProfileHead } from "@/components/account";
import { ProductAnalyticsSwitch } from "@/components/product-analytics";
import { AppText, FlatRow, Screen, Segmented } from "@/components/ui";
import { useLogout } from "@/hooks/use-logout";
import { shiftsEnabled } from "@/services/shifts";
import { usePos } from "@/store/pos-store";
import { isCashier, useAuthStore } from "@/store/session-store";
import { colors } from "@/theme";

type Tab = "profile" | "security";

/** Profil kasir (AUTH-11, POS-16), Part 7A Arah C: tab Profil | Keamanan. */
export default function KasirProfile() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const cashier = isCashier(user);
  const posActive = usePos((s) => s.active);
  const [tab, setTab] = useState<Tab>("profile");
  const name = user?.fullName ?? "";

  return (
    <Screen title="Profil" back={() => (router.canGoBack() ? router.back() : router.replace("/kasir"))} contentStyle={{ gap: 10 }}>
      <ProfileHead
        name={name}
        role={cashier ? "Kasir" : "Pemilik · Mode Kasir"}
        sub={user?.username ? `Username: ${user.username}` : undefined}
      />
      {cashier ? (
        <AppText variant="small" color={colors.muted}>Produk dan laporan dikelola pemilik usaha.</AppText>
      ) : null}
      <Segmented
        label="Bagian profil"
        value={tab}
        onChange={setTab}
        options={[
          { value: "profile", label: "Profil", testID: "tab-profile" },
          { value: "security", label: "Keamanan", testID: "tab-security" },
        ]}
      />
      {tab === "profile" ? (
        <MenuSection band={false}>
          {!cashier ? <FlatRow title="Kembali ke beranda pemilik" chevron onPress={() => router.replace("/home")} /> : null}
          {shiftsEnabled && (cashier || posActive) ? (
            <FlatRow title="Shift kasir" subtitle="Buka dan tutup shift, cocokkan uang di laci" chevron
              onPress={() => router.push("/kasir/shift")} testID="menu-shift" />
          ) : null}
          <FlatRow
            title="Notifikasi pembayaran"
            subtitle="Banner dan suara saat uang masuk"
            chevron
            onPress={() => router.push("/payment-voice")}
            testID="menu-payment-voice"
          />
          <FlatRow
            title="Bantuan"
            subtitle={cashier ? "Lupa password? Minta pemilik usaha" : "Pertanyaan umum dan Merchant Care"}
            chevron
            onPress={() => cashier
              ? Alert.alert("Bantuan", "Lupa password atau akun bermasalah? Minta pemilik usaha mengatur ulang akunmu.")
              : router.push("/help")}
            testID="menu-help"
          />
        </MenuSection>
      ) : (
        <View>
          <MenuSection band={false}>
            <FlatRow title="Ubah password" chevron onPress={() => router.push("/change-password")} testID="menu-change-password" />
            <ProductAnalyticsSwitch />
          </MenuSection>
          <MenuSection>
            {/* useLogout asks "Keluar dan buang N item?" when the cart has items; an empty cart logs out right away. */}
            <FlatRow title="Keluar" danger onPress={() => void logout()} testID="btn-profile-logout" />
          </MenuSection>
        </View>
      )}
    </Screen>
  );
}
