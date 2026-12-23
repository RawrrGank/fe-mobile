import { router } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";

import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { CopyRow, MenuSection, ProfileHead, SuspendedRow } from "@/components/account";
import { AppText, Button, FlatRow, Screen, Segmented } from "@/components/ui";
import { useLogout } from "@/hooks/use-logout";
import { useOutlets } from "@/hooks/use-outlets";
import { useApiQuery } from "@/hooks/use-api-query";
import { account } from "@/services/account";
import { auth } from "@/services/auth";
import { usePos } from "@/store/pos-store";
import { useAuthStore, withSession } from "@/store/session-store";
import { colors, fonts } from "@/theme";

type Tab = "profile" | "security";

/**
 * Akun pemilik (AUTH-10), Part 7A Arah C: tab Profil | Keamanan.
 * The tab is local state on purpose, so Akun always opens on Profil (Keluar lives in Keamanan).
 */
export default function Account() {
  const user = useAuthStore((s) => s.user);
  const posActive = usePos((s) => s.active);
  const logout = useLogout();
  const [tab, setTab] = useState<Tab>("profile");
  const me = useApiQuery(["account", "me"], () => withSession((token) => auth.me(token)));
  const { value: outlets, refresh: refreshOutlets } = useOutlets();
  const merchant = useApiQuery(["account", "merchant"], account.merchant);
  const pull = usePullRefresh(me.refresh, merchant.refresh, refreshOutlets);
  const name = me.value?.name ?? user?.fullName ?? "";
  const email = me.value?.email ?? user?.email ?? undefined;
  const business = merchant.value?.businessName;

  const confirmLogout = (all: boolean) =>
    Alert.alert(
      all ? "Keluar dari semua perangkat?" : "Keluar dari akun?",
      all
        ? "Semua sesi aktif akunmu dicabut, termasuk di HP ini. Pakai bila HP hilang atau pernah dipinjam orang lain."
        : "Kamu perlu masuk lagi untuk membuka aplikasi.",
      [
        { text: "Batal", style: "cancel" },
        { text: all ? "Keluar dari semua" : "Keluar", style: "destructive", onPress: () => void logout(all) },
      ],
    );

  return (
    <Screen {...pull} title="Akun" back={() => (router.canGoBack() ? router.back() : router.replace("/home"))} contentStyle={{ gap: 10 }}>
      <ProfileHead name={name} role={business ? `Pemilik · ${business}` : "Pemilik"} sub={email} />
      {merchant.value && merchant.value.status !== "ACTIVE" ? <SuspendedRow /> : null}
      <Segmented
        label="Bagian akun"
        value={tab}
        onChange={setTab}
        options={[
          { value: "profile", label: "Profil", testID: "tab-account-profile" },
          { value: "security", label: "Keamanan", testID: "tab-account-security" },
        ]}
      />

      {tab === "profile" ? (
        <View>
          <MenuSection title="Usaha" band={false}>
            {merchant.value?.merchantCode ? <CopyRow label="Kode merchant" value={merchant.value.merchantCode} testID="row-merchant-code" /> : null}
            {merchant.value?.mid ? <CopyRow label="MID" value={merchant.value.mid} testID="row-mid" /> : null}
            {merchant.error ? (
              <View style={{ paddingVertical: 10, gap: 2 }}>
                <AppText variant="small" color={colors.muted}>Profil usaha belum bisa dimuat.</AppText>
                <Button title="Coba lagi" variant="link" onPress={merchant.retry} style={{ alignSelf: "flex-start" }} />
              </View>
            ) : null}
            <FlatRow
              title="Outlet"
              right={outlets ? <RightText>{`${outlets.length} outlet`}</RightText> : undefined}
              chevron
              onPress={() => router.push("/outlets")}
              testID="menu-outlets"
            />
            <FlatRow
              title="Kasir (POS)"
              right={<RightText color={posActive ? colors.success : colors.muted}>{posActive ? "Aktif" : "Nonaktif"}</RightText>}
              chevron
              onPress={() => router.push("/pos")}
              testID="menu-pos"
            />
          </MenuSection>
          <MenuSection title="Pengaturan">
            <FlatRow
              title="Notifikasi pembayaran"
              subtitle="Banner dan suara saat uang masuk"
              chevron
              onPress={() => router.push("/payment-voice")}
              testID="menu-payment-voice"
            />
          </MenuSection>
          <MenuSection>
            <FlatRow
              title="Bantuan"
              subtitle="Pusat bantuan dan Merchant Care"
              chevron
              // TODO(PM): tautan pusat bantuan dan kontak Merchant Care belum ditetapkan.
              onPress={() => Alert.alert("Bantuan", "Pusat bantuan belum tersedia di aplikasi. Hubungi Merchant Care melalui kanal resmi BNI.")}
            />
          </MenuSection>
        </View>
      ) : (
        <View>
          <MenuSection band={false}>
            <FlatRow title="Ubah password" chevron onPress={() => router.push("/change-password")} testID="menu-change-password" />
            <FlatRow
              title="Keluar dari semua perangkat"
              subtitle="Pakai bila HP hilang atau dipinjam"
              chevron
              onPress={() => confirmLogout(true)}
              testID="menu-logout-all"
            />
          </MenuSection>
          <MenuSection>
            <FlatRow title="Keluar" danger onPress={() => confirmLogout(false)} testID="menu-logout" />
          </MenuSection>
        </View>
      )}
    </Screen>
  );
}

function RightText({ children, color = colors.muted }: { children: string; color?: string }) {
  return <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={color}>{children}</AppText>;
}
