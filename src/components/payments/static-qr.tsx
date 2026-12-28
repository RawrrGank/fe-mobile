import { useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import type Svg from "react-native-svg";

import { DrawingCapture } from "@/components/export/drawing";
import { exportPdfBytes, exportPng } from "@/components/export/export-file";
import { AppText, Button } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { rupiah } from "@/lib/format";
import { simulateMockStaticPayment } from "@/mocks/payments";
import { useMock } from "@/services/http";
import { downloadStaticQrPdf, payments } from "@/services/payments";
import { colors } from "@/theme";

import { useIPadQrFrame } from "./ipad-qr-layout";
import { QrCode, useQrGraphic } from "./qr-code";
import { buildQrPoster, distinctOutletName, POSTER_PNG_WIDTH } from "./qr-poster";

const STATIC_DEMO_AMOUNT = 22_000;

/** Static QRIS of one outlet with its download/share actions; used by the QRIS screen and the Kasir "Statis" tab. */
export function StaticQrPanel({ outletId, cashier, children }: { outletId?: string; cashier: boolean; children?: ReactNode }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const posterRef = useRef<Svg>(null);
  const staticQr = useApiQuery(["payments", "static-qr", outletId], () => payments.staticQr(outletId!), { enabled: !!outletId });
  const graphic = useQrGraphic(staticQr.value?.qrString);
  const qrFrame = useIPadQrFrame(250, 74);

  const info = staticQr.value && {
    merchantName: staticQr.value.displayNameQris,
    outletName: staticQr.value.outlet?.name,
    nmid: staticQr.value.nmid,
  };
  const poster = graphic && info ? buildQrPoster(graphic, info) : undefined;
  const outletName = info && distinctOutletName(info);

  const exportPoster = (download: boolean) => exportPng(poster!, posterRef.current!, {
    name: "qris-statis", title: download ? "Simpan QRIS" : "Bagikan QRIS", download, pixelWidth: POSTER_PNG_WIDTH,
  });

  async function run(action: () => Promise<unknown>) {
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
      </> : !graphic || !info || !poster ? outletId ? <ActivityIndicator color={colors.tealDark} /> : null : (
        <>
          <View style={styles.card}>
            <View style={styles.header}>
              <AppText variant="h1" center>{info.merchantName}</AppText>
              {outletName ? <AppText variant="small" center>{outletName}</AppText> : null}
              <AppText variant="caption">NMID {info.nmid}</AppText>
            </View>
            <View style={styles.body}>
              <View style={[styles.code, qrFrame]}><QrCode graphic={graphic} /></View>
              <AppText variant="h2">Scan untuk bayar</AppText>
            </View>
            <View style={styles.footer}>
              <AppText variant="small" color={colors.muted} center>Pelanggan isi nominal setelah memindai QR</AppText>
            </View>
          </View>
          <DrawingCapture ref={posterRef} drawing={poster} />
          <View style={styles.actions}>
            <View style={styles.action}><Button title="Unduh" variant="tonal" disabled={busy} onPress={() => void run(() => exportPoster(true))} /></View>
            <View style={styles.action}><Button title="Bagikan" disabled={busy} onPress={() => void run(() => exportPoster(false))} /></View>
          </View>
          {useMock && !cashier && outletId ? (
            <Button title={`Simulasikan pembayaran ${rupiah(STATIC_DEMO_AMOUNT)}`} variant="outline"
              onPress={() => simulateMockStaticPayment(outletId, STATIC_DEMO_AMOUNT)} />
          ) : null}
          {!useMock && !cashier && outletId ? <Button title="PDF siap cetak" variant="outline" disabled={busy}
            onPress={() => void run(async () => exportPdfBytes(await downloadStaticQrPdf(outletId), { name: "qris-statis", title: "Simpan QRIS siap cetak" }))} /> : null}
        </>
      )}
      {children}
      {busy && <ActivityIndicator color={colors.tealDark} />}
      {error ? <AppText color={colors.danger} accessibilityLiveRegion="polite">{error}</AppText> : null}
    </>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 20, overflow: "hidden" },
  header: { backgroundColor: colors.teal, alignItems: "center", paddingVertical: 16, paddingHorizontal: 20, gap: 2 },
  body: { alignItems: "center", paddingTop: 12, paddingBottom: 16, paddingHorizontal: 20, gap: 8 },
  code: { width: "100%", maxWidth: 250, aspectRatio: 1 },
  footer: { borderTopColor: colors.borderSoft, borderTopWidth: 1, paddingVertical: 12, paddingHorizontal: 20 },
  actions: { flexDirection: "row", gap: 12 },
  action: { flex: 1 },
});
