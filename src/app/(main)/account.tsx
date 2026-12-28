import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, View } from "react-native";

import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { CopyRow, MenuSection, ProfileHead, SuspendedRow } from "@/components/account";
import { AppText, Button, FlatRow, Screen, Segmented } from "@/components/ui";
import { VoiceSwitch } from "@/components/payment-voice";
import { ProductAnalyticsSwitch } from "@/components/product-analytics";
import { useLogout } from "@/hooks/use-logout";
import { useOutlets } from "@/hooks/use-outlets";
import { useApiQuery } from "@/hooks/use-api-query";
import { authenticateBiometric, biometricLabel } from "@/lib/biometrics";
import { secureStoreAvailable } from "@/lib/secure-storage";
import { account } from "@/services/account";
import { auth } from "@/services/auth";
import { supportTicketsEnabled } from "@/services/support";
import { useAppLock, verifyOwner } from "@/store/app-lock-store";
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
              subtitle={supportTicketsEnabled ? "Pertanyaan umum dan pengaduan" : "Pertanyaan umum dan Merchant Care"}
              chevron
              onPress={() => router.push("/help")}
              testID="menu-help"
            />
          </MenuSection>
        </View>
      ) : (
        <View>
          <MenuSection band={false}>
            <FlatRow title="Ubah password" chevron onPress={() => router.push("/change-password")} testID="menu-change-password" />
            {secureStoreAvailable ? <AppLockRows /> : null}
            <ProductAnalyticsSwitch />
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

/** Kunci aplikasi: ganti PIN dan sakelar biometrik. Keduanya meminta verifikasi pemilik lebih dulu. */
function AppLockRows() {
  const enabled = useAppLock((s) => !!s.record?.biometric);
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void biometricLabel().then((value) => { if (alive) setLabel(value); });
    return () => { alive = false; };
  }, []);

  const changePin = async () => {
    if (await verifyOwner("Ubah PIN aplikasi.")) useAppLock.setState({ changing: true });
  };
  const toggle = async (next: boolean) => {
    if (!(await verifyOwner(`${next ? "Aktifkan" : "Matikan"} ${label}.`))) return;
    if (next && !(await authenticateBiometric("Aktifkan untuk wondr merchant"))) return;
    useAppLock.getState().setBiometric(next);
  };

  return (
    <>
      <FlatRow title="Ubah PIN aplikasi" subtitle="Untuk membuka aplikasi, refund, dan ganti rekening" chevron onPress={() => void changePin()} testID="menu-change-pin" />
      {label ? <VoiceSwitch title={`Pakai ${label}`} subtitle="Pengganti PIN di HP ini" value={enabled} onChange={(next) => void toggle(next)} testID="switch-biometric" /> : null}
    </>
  );
}

function RightText({ children, color = colors.muted }: { children: string; color?: string }) {
  return <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={color}>{children}</AppText>;
}
