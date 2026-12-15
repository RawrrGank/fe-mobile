import { Redirect, router } from "expo-router";
import { useState } from "react";

import { VoiceSwitch } from "@/components/payment-voice";
import { AppText, BottomSheet, Button, Card, Notice, Screen, SheetOption } from "@/components/ui";
import { OUTLETS } from "@/mocks/fixtures";
import { useMock } from "@/services/http";
import { showPaymentBanner, speakPayment } from "@/services/payment-voice";
import { usePaymentVoice } from "@/store/payment-voice-store";
import { isCashier, useSession } from "@/store/session-store";

const outlets = [{ id: "all", name: "Semua outlet" }, ...OUTLETS];

export default function PaymentVoice() {
  const user = useSession((session) => session.user);
  const cashier = isCashier(user);
  const { enabled, banner, speakAmount, outletId } = usePaymentVoice();
  const [choosing, setChoosing] = useState(false);
  const [error, setError] = useState("");
  const [checkingVoice, setCheckingVoice] = useState(false);
  const outlet = outlets.find((item) => item.id === outletId);

  if (!user) return <Redirect href="/login" />;
  if (cashier && user.mustChangePassword) return <Redirect href="/change-password" />;

  const back = () => router.canGoBack() ? router.back() : router.replace(cashier ? "/kasir/profile" : "/account");

  return (
    <Screen title="Notifikasi Pembayaran" back={back}>
      <Notice tone="info" icon="info">
        {useMock
          ? "Demo banner dan suara untuk simulasi pembayaran QRIS saat aplikasi terbuka."
          : "Pembayaran QRIS baru ditampilkan dan dibacakan saat aplikasi terbuka, sesuai pengaturan di bawah."}
      </Notice>
      <AppText variant="bodyStrong">Banner di layar</AppText>
      <Card>
        <VoiceSwitch title="Tampilkan banner saat pembayaran masuk"
          subtitle="Kartu singkat muncul di atas layar selama 5 detik"
          value={banner} onChange={(value) => usePaymentVoice.setState({ banner: value })} />
      </Card>
      <Button title="Tes banner" variant="outline" disabled={!banner}
        onPress={() => showPaymentBanner(22_000, "Contoh notifikasi")} testID="btn-test-banner" />
      <AppText variant="bodyStrong">Suara</AppText>
      <Card>
        <VoiceSwitch title="Bunyikan saat pembayaran masuk"
          subtitle={useMock ? "Untuk pembayaran QRIS demo" : cashier ? "Untuk pesanan QRIS milikmu" : "Untuk pembayaran QRIS berhasil"}
          value={enabled} onChange={(value) => usePaymentVoice.setState({ enabled: value })} />
        <VoiceSwitch title="Sebutkan nominal" subtitle="Bacakan jumlah rupiah yang diterima"
          value={speakAmount} onChange={(value) => usePaymentVoice.setState({ speakAmount: value })} />
      </Card>
      {useMock && !cashier ? (
        <>
          <AppText variant="bodyStrong">Outlet yang dibunyikan</AppText>
          <Button title={outlet?.name ?? "Semua outlet"} onPress={() => setChoosing(true)} variant="outline" disabled={!enabled} />
          <BottomSheet title="Pilih outlet" visible={choosing} onClose={() => setChoosing(false)}>
            {outlets.map((item) => (
              <SheetOption key={item.id} label={item.name} selected={outletId === item.id} onPress={() => {
                usePaymentVoice.setState({ outletId: item.id });
                setChoosing(false);
              }} />
            ))}
          </BottomSheet>
        </>
      ) : null}
      <Button title="Tes suara" loading={checkingVoice} onPress={async () => {
        setError("");
        setCheckingVoice(true);
        try {
          await speakPayment(22_000, speakAmount, setError);
        } finally {
          setCheckingVoice(false);
        }
      }} />
      {error ? <Notice>{error}</Notice> : null}
    </Screen>
  );
}
