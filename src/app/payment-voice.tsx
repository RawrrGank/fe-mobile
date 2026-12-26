import { Redirect, router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { VoiceSwitch } from "@/components/payment-voice";
import { AppText, BottomSheet, FlatRow, Screen, SheetOption } from "@/components/ui";
import { OUTLETS } from "@/mocks/fixtures";
import { useMock } from "@/services/http";
import { showPaymentBanner, speakPayment } from "@/services/payment-voice";
import { usePaymentVoice } from "@/store/payment-voice-store";
import { isCashier, useAuthStore } from "@/store/session-store";
import { colors } from "@/theme";

const outlets = [{ id: "all", name: "Semua outlet" }, ...OUTLETS];

/** Notifikasi Pembayaran (Part 7B): one flat list of switches and a single "Coba notifikasi". */
export default function PaymentVoice() {
  const user = useAuthStore((session) => session.user);
  const cashier = isCashier(user);
  const { enabled, banner, speakAmount, outletId } = usePaymentVoice();
  const [choosing, setChoosing] = useState(false);
  const [error, setError] = useState("");
  const [trying, setTrying] = useState(false);
  const outlet = outlets.find((item) => item.id === outletId);

  if (!user) return <Redirect href="/login" />;
  if (cashier && user.mustChangePassword) return <Redirect href="/change-password" />;

  const back = () => router.canGoBack() ? router.back() : router.replace(cashier ? "/kasir/profile" : "/account");
  // The outlet choice only filters the demo simulation today.
  const showOutlet = useMock && !cashier;

  const tryIt = async () => {
    setError("");
    if (banner) showPaymentBanner(22_000, "Contoh notifikasi");
    if (!enabled) return;
    setTrying(true);
    try {
      await speakPayment(22_000, speakAmount, setError);
    } finally {
      setTrying(false);
    }
  };

  return (
    <Screen title="Notifikasi Pembayaran" back={back}>
      <AppText variant="small" color={colors.muted}>
        {useMock
          ? "Demo: berlaku untuk simulasi pembayaran QRIS saat aplikasi terbuka."
          : "Berlaku untuk pembayaran QRIS baru saat aplikasi terbuka."}
      </AppText>
      <View>
        <AppText variant="caption" color={colors.muted} style={{ marginTop: 8 }}>SAAT PEMBAYARAN MASUK</AppText>
        <VoiceSwitch
          title="Banner di layar"
          subtitle="Nominal tampil di atas layar selama 5 detik"
          value={banner}
          onChange={(value) => usePaymentVoice.setState({ banner: value })}
          testID="switch-banner"
        />
        <VoiceSwitch
          title="Suara"
          subtitle={cashier ? "Untuk pesanan QRIS milikmu" : useMock ? "Untuk pembayaran QRIS demo" : "Untuk pembayaran QRIS berhasil"}
          value={enabled}
          onChange={(value) => { setError(""); usePaymentVoice.setState({ enabled: value }); }}
          testID="switch-voice"
        />
        {error ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">{error}</AppText> : null}
        <VoiceSwitch
          indent
          title="Sebutkan nominal"
          subtitle={enabled ? "Bacakan jumlah rupiah yang diterima" : "Nyalakan Suara dulu"}
          value={speakAmount}
          disabled={!enabled}
          onChange={(value) => usePaymentVoice.setState({ speakAmount: value })}
          testID="switch-amount"
        />
        {showOutlet ? (
          <FlatRow
            title="Outlet yang dibunyikan"
            subtitle={enabled ? outlet?.name ?? "Semua outlet" : "Nyalakan Suara dulu"}
            chevron
            disabled={!enabled}
            onPress={() => setChoosing(true)}
            testID="row-voice-outlet"
          />
        ) : null}
        <FlatRow
          icon="bell"
          title={trying ? "Memutar…" : "Coba notifikasi"}
          subtitle={banner || enabled ? "Putar banner dan suara sesuai pengaturan" : "Nyalakan Banner atau Suara dulu"}
          disabled={trying || (!banner && !enabled)}
          onPress={() => void tryIt()}
          testID="row-try-notification"
        />
      </View>
      <BottomSheet title="Outlet yang dibunyikan" visible={choosing} onClose={() => setChoosing(false)}>
        {outlets.map((item) => (
          <SheetOption key={item.id} label={item.name} selected={outletId === item.id} onPress={() => {
            usePaymentVoice.setState({ outletId: item.id });
            setChoosing(false);
          }} />
        ))}
      </BottomSheet>
    </Screen>
  );
}
