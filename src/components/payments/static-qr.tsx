import { useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText, Button } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { rupiah } from "@/lib/format";
import { simulateMockStaticPayment } from "@/mocks/payments";
import { useMock } from "@/services/http";
import { downloadStaticQrPdf, payments } from "@/services/payments";
import { colors } from "@/theme";

import { exportQr, exportQrPdf } from "./export-qr";
import { useIPadQrFrame } from "./ipad-qr-layout";
import { QrCode, useQrGraphic } from "./qr-code";

const STATIC_DEMO_AMOUNT = 22_000;

/** Static QRIS of one outlet with its download/share actions; used by the QRIS screen and the Kasir "Statis" tab. */
export function StaticQrPanel({ outletId, cashier, children }: { outletId?: string; cashier: boolean; children?: ReactNode }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const staticQr = useApiQuery(["payments", "static-qr", outletId], () => payments.staticQr(outletId!), { enabled: !!outletId });
  const graphic = useQrGraphic(staticQr.value?.qrString);
  const qrFrame = useIPadQrFrame(250, 74);

  async function run(action: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (failure) {
      if (!(failure instanceof Error && failure.name === "AbortError")) setError(failure instanceof Error ? failure.message : "Silakan coba lagi.");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      {staticQr.error ? <>
        <AppText>{staticQr.error}</AppText>
        <Button title="Coba Lagi" variant="outline" onPress={staticQr.retry} />
      </> : !graphic ? outletId ? <ActivityIndicator color={colors.tealDark} /> : null : (
        <>
          <View style={styles.card}>
            <AppText variant="h2" center>{staticQr.value?.displayNameQris}</AppText>
            <AppText center>{staticQr.value?.outlet?.name}</AppText>
            <AppText color={colors.muted}>NMID {staticQr.value?.nmid}</AppText>
            <View style={[styles.code, qrFrame]}><QrCode graphic={graphic} /></View>
            <AppText color={colors.muted} center>Pelanggan memasukkan nominal setelah memindai QR.</AppText>
          </View>
          <View style={styles.actions}>
            <View style={styles.action}><Button title="Unduh" variant="outline" disabled={busy} onPress={() => void run(() => exportQr(graphic, true))} /></View>
            <View style={styles.action}><Button title="Bagikan" variant="outline" disabled={busy} onPress={() => void run(() => exportQr(graphic, false))} /></View>
          </View>
          {useMock && !cashier && outletId ? (
            <Button title={`Simulasikan pembayaran ${rupiah(STATIC_DEMO_AMOUNT)}`} variant="outline"
              onPress={() => simulateMockStaticPayment(outletId, STATIC_DEMO_AMOUNT)} />
          ) : null}
          {!useMock && !cashier && outletId ? <Button title="PDF siap cetak" variant="outline" disabled={busy}
            onPress={() => void run(async () => exportQrPdf(await downloadStaticQrPdf(outletId)))} /> : null}
        </>
      )}
      {children}
      {busy && <ActivityIndicator color={colors.tealDark} />}
      {error ? <AppText color={colors.danger} accessibilityLiveRegion="polite">{error}</AppText> : null}
    </>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.borderSoft, borderWidth: 1, borderRadius: 20, padding: 20, alignItems: "center", gap: 8 },
  code: { width: "100%", maxWidth: 250, aspectRatio: 1, marginVertical: 8 },
  actions: { flexDirection: "row", gap: 12 },
  action: { flex: 1 },
});
