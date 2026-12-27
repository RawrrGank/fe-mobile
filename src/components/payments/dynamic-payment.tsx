import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { router, useIsFocused } from "expo-router";
import { useQuery } from "@tanstack/react-query";

import { AppText, Button, FlatRow, Icon, Screen, confirmDialog } from "@/components/ui";
import { QrCode, useQrGraphic } from "@/components/payments/qr-code";
import { StatusText } from "@/components/payments/status-text";
import { usePaymentWrites } from "@/hooks/use-mutations";
import { paymentStatusQuery } from "@/hooks/use-payment-status";
import { CONNECTION_LOST, errorMessage } from "@/lib/errors";
import { rupiah, timeWib } from "@/lib/format";
import { useMock } from "@/services/http";
import { NEEDS_REVIEW_TEXT, type Status } from "@/services/payments";
import { simulateMockPayment } from "@/mocks/payments";
import { showBanner } from "@/store/in-app-banner-store";
import { clock, secondsLeft, useActiveQr } from "@/store/active-qr-store";
import type { OutletRef } from "@/types";
import { colors, fonts } from "@/theme";

import { iPadQrColumn, useIPadQrFrame } from "./ipad-qr-layout";

/** Data QR yang ditampilkan. `qrString`/`validityPeriod` opsional: backend belum menjaminnya untuk PENDING. */
export type PayQr = {
  paymentId: string;
  amount: number;
  outlet: OutletRef | null;
  status: Status;
  qrString?: string | null;
  validityPeriod?: string | null;
  note?: string;
};

const QR_SECONDS = 900;
const POLL_MS = 1500;

/**
 * Layar QR untuk pelanggan: status, nominal, QR, sisa waktu, Cek/Batalkan. Dipakai setelah Buat QR,
 * saat QR dibuka lagi dari Beranda/Riwayat, dan untuk status akhir (berhasil, kedaluwarsa, dll).
 */
export function DynamicPayment({ qr, onBack, onNew, kasir = false, visible = true }: {
  qr: PayQr;
  onBack: () => void;
  /** Buat QR baru. `sameAmount`: pakai nominal dan outlet yang sama (kedaluwarsa/dibatalkan). */
  onNew: (sameAmount: boolean) => void;
  kasir?: boolean;
  visible?: boolean;
}) {
  // Hasil "Cek" atau "Batalkan"; status dari polling digabung di bawah.
  const [checked, setStatus] = useState(qr.status);
  const focused = useIsFocused();
  const [polling, setPolling] = useState(qr.status === "PENDING");
  const [openedAt] = useState(Date.now);
  const { data, dataUpdatedAt, errorUpdatedAt } = useQuery({ ...paymentStatusQuery(qr.paymentId), enabled: visible && focused && polling, refetchInterval: POLL_MS });
  // Satu kegagalan sesaat diabaikan; tampil bila sudah dua putaran tanpa hasil.
  const disconnected = errorUpdatedAt - Math.max(dataUpdatedAt, openedAt) >= POLL_MS * 2;
  const polled = data && data.status !== "PENDING" ? data.status : undefined;
  const status = checked === "PENDING" ? polled ?? checked : checked;
  const completedAt = data?.completedAt ?? undefined;
  if (polling && status !== "PENDING") setPolling(false);
  const [now, setNow] = useState(Date.now);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const checkingRef = useRef(false);
  const writes = usePaymentWrites();
  const graphic = useQrGraphic(qr.qrString ?? undefined);
  const qrFrame = useIPadQrFrame(300, 74);

  const seconds = secondsLeft(qr.validityPeriod, now);
  const timed = seconds !== undefined;
  const expired = status === "PENDING" && seconds === 0;
  const active = status === "PENDING" && !expired;
  const shown: Status = expired ? "EXPIRED" : status;

  const activeRef = useRef(active);
  useEffect(() => { activeRef.current = active; }, [active]);

  // QR yang sudah tidak menunggu keluar dari daftar QR aktif di Beranda.
  useEffect(() => {
    if (!active) useActiveQr.getState().remove(qr.paymentId);
  }, [active, qr.paymentId]);

  // Keluar saat QR masih berlaku (header, Back sistem, atau Tutup): QR tidak dibatalkan (T-1).
  useEffect(() => () => {
    if (!activeRef.current || kasir) return;
    showBanner({
      title: `QR ${rupiah(qr.amount)} masih aktif`,
      message: "Ada di Beranda.",
      tone: "info",
      onPress: () => router.push({ pathname: "/qr/[id]", params: { id: qr.paymentId } }),
    });
  }, [kasir, qr.amount, qr.paymentId]);

  useEffect(() => {
    if (!active || !visible || !timed) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active, visible, timed]);

  async function check(cancel = false) {
    if (checkingRef.current) return;
    checkingRef.current = true;
    setChecking(true);
    setError("");
    try {
      const result = await (cancel ? writes.cancel(qr.paymentId) : writes.inquiry(qr.paymentId));
      setStatus((current) => current === "SUCCESS" ? current : result.status);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      checkingRef.current = false;
      setChecking(false);
    }
  }

  const confirmCancel = () => confirmDialog(
    "Batalkan QR?",
    "Pelanggan tidak akan bisa membayar dengan kode ini setelah dibatalkan.",
    [
      { text: "Kembali", style: "cancel" },
      { text: "Ya, Batalkan QR", style: "destructive", onPress: () => void check(true) },
    ],
  );

  const outletLine = qr.outlet ? `${qr.outlet.name}${qr.outlet.code ? ` · ${qr.outlet.code}` : ""}` : undefined;
  const openDetail = () => router.push({ pathname: "/transactions/[id]", params: { id: qr.paymentId } });

  if (shown === "SUCCESS") {
    return (
      <Screen title="Pembayaran" back={onBack}>
        <View style={styles.center}>
          <View style={styles.check}><Icon name="check" size={40} color={colors.success} /></View>
          <AppText variant="h2" color={colors.success} accessibilityLiveRegion="polite">Pembayaran berhasil</AppText>
          <AppText variant="amount" style={styles.bigAmount}>{rupiah(qr.amount)}</AppText>
        </View>
        <View>
          {outletLine ? <FlatRow icon="store" title="Outlet" subtitle={outletLine} /> : null}
          <FlatRow icon="clock" title="Jam" subtitle={`${timeWib(completedAt ?? new Date(now).toISOString())} WIB`} bottomBorder={false} />
        </View>
        <View style={{ flexGrow: 1 }} />
        <Button title="Selesai" onPress={kasir ? onBack : () => router.replace("/home")} />
        {!kasir ? <Button title="Lihat Detail Transaksi" variant="outline" onPress={openDetail} /> : null}
        <Button title="Terima pembayaran lagi" variant="link" onPress={() => onNew(false)} />
      </Screen>
    );
  }

  return (
    <Screen title="Terima Pembayaran" back={onBack} contentStyle={iPadQrColumn}>
      {useMock && kasir ? <AppText color={colors.muted}>Mode demo · kode QR tidak menerima pembayaran sungguhan</AppText> : null}
      <View style={styles.card}>
        <View accessibilityLiveRegion="polite"><StatusText status={shown} /></View>
        <AppText variant="amount" style={styles.bigAmount}>{rupiah(qr.amount)}</AppText>
        {outletLine ? <AppText color={colors.muted} center>{outletLine}</AppText> : null}
        {qr.note ? <AppText color={colors.muted} center>{qr.note}</AppText> : null}
        {active && graphic ? <View style={[styles.code, qrFrame]}><QrCode graphic={graphic} /></View> : null}
        {active && !graphic ? <AppText color={colors.muted} center>
          Kode QR tidak tersedia di perangkat ini. Kamu tetap bisa mengecek atau membatalkan pembayaran ini.
        </AppText> : null}
        {active && seconds !== undefined ? <>
          <AppText style={{ fontFamily: fonts.bold }}>Berakhir dalam {clock(seconds)}</AppText>
          <View style={styles.track} accessibilityElementsHidden><View style={[styles.fill, { width: `${Math.min(1, seconds / QR_SECONDS) * 100}%` }]} /></View>
        </> : null}
        {shown === "EXPIRED" ? <AppText color={colors.muted} center>Pelanggan tidak bisa membayar QR ini lagi.</AppText> : null}
        {shown === "CANCELLED" ? <AppText color={colors.muted} center>QR ini dibatalkan. Pelanggan tidak bisa membayar lagi.</AppText> : null}
        {shown === "NEEDS_REVIEW" ? <AppText color={colors.muted} center>{`${NEEDS_REVIEW_TEXT} Buka detail untuk melihat kode referensinya.`}</AppText> : null}
      </View>
      {error ? <AppText color={colors.danger} accessibilityLiveRegion="polite">{error}</AppText>
        : active && disconnected ? <AppText color={colors.danger} accessibilityLiveRegion="polite">{CONNECTION_LOST}</AppText> : null}
      <View style={{ flexGrow: 1 }} />
      {active ? <>
        <Button title="Cek Pembayaran" disabled={checking} loading={checking} onPress={() => void check()} />
        {useMock && graphic ? <Button title="Simulasikan Pembayaran" variant="outline" disabled={checking} onPress={() => {
          simulateMockPayment(qr.paymentId);
          void check();
        }} /> : null}
        <View style={styles.links}>
          <Button title="Batalkan QR" variant="link" disabled={checking} onPress={confirmCancel} />
          <Button title="Tutup" variant="link" onPress={onBack} />
        </View>
      </> : null}
      {shown === "EXPIRED" ? <>
        <Button title="Buat QR baru" onPress={() => onNew(true)} />
        <Button title="Cek sekali lagi" variant="link" disabled={checking} onPress={() => void check()} />
      </> : null}
      {shown === "CANCELLED" ? <Button title="Buat QR baru" onPress={() => onNew(true)} /> : null}
      {shown === "NEEDS_REVIEW" ? <Button title="Lihat detail" variant="outline" onPress={openDetail} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.borderSoft, borderWidth: 1, borderRadius: 20, padding: 20, alignItems: "center", gap: 8 },
  center: { alignItems: "center", gap: 8, paddingVertical: 16 },
  check: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.successBg, alignItems: "center", justifyContent: "center" },
  bigAmount: { fontSize: 34, lineHeight: 42 },
  code: { width: "100%", maxWidth: 300, aspectRatio: 1, marginVertical: 8 },
  track: { width: "100%", height: 6, borderRadius: 3, backgroundColor: colors.divider, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: colors.tealDeep },
  links: { flexDirection: "row", justifyContent: "space-between" },
});
