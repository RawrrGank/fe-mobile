import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { router, useFocusEffect } from "expo-router";

import { AppText, Button, Icon, Screen, TextField } from "@/components/ui";
import { exportQr } from "@/components/payments/export-qr";
import { QrCode, useQrGraphic } from "@/components/payments/qr-code";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { rupiah } from "@/lib/format";
import { simulateMockPayment } from "@/mocks/payments";
import { useMock } from "@/services/http";
import { MAX_QRIS_AMOUNT, payments, statusLabel, type DynamicQr } from "@/services/payments";
import { colors } from "@/theme";

const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "⌫"];
const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Silakan coba lagi.";

export default function Qris() {
  const [mode, setMode] = useState<"static" | "amount" | "dynamic">("static");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [dynamic, setDynamic] = useState<DynamicQr>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const staticQr = usePaymentRequest(payments.staticQr);
  const graphic = useQrGraphic(staticQr.value?.qrString);
  const valid = Number(amount) > 0 && Number(amount) <= MAX_QRIS_AMOUNT;

  async function run(action: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (failure) {
      if (!(failure instanceof Error && failure.name === "AbortError")) setError(errorMessage(failure));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  const openStatic = () => {
    setMode("static");
    setError("");
  };

  if (mode === "dynamic" && dynamic) {
    return <DynamicPayment key={dynamic.paymentId} qr={dynamic} note={note.trim()} onBack={openStatic} onNew={() => setMode("amount")} />;
  }

  return (
    <Screen title={mode === "static" ? "QRIS" : "QRIS Dinamis"}
      back={() => {
        if (locked.current) return;
        if (mode === "amount") openStatic();
        else if (router.canGoBack()) router.back();
        else router.replace("/home");
      }}
      footer={mode === "static"
        ? <Button title="Buat QRIS Dinamis" disabled={busy} onPress={() => { setError(""); setMode("amount"); }} />
        : <Button title="Buat Kode QR" disabled={!valid || busy} onPress={() => void run(async () => {
          setDynamic(await payments.create(Number(amount), note.trim() || undefined));
          setMode("dynamic");
        })} />}>
      {useMock && <AppText color={colors.muted}>Mode demo · kode QR tidak menerima pembayaran sungguhan</AppText>}
      {mode === "static" ? (
        <>
          <AppText variant="h2">QRIS Statis</AppText>
          {staticQr.error ? <>
            <AppText>{staticQr.error}</AppText>
            <Button title="Coba Lagi" variant="outline" onPress={staticQr.retry} />
          </> : !graphic ? <ActivityIndicator color={colors.tealDark} /> : (
            <>
              <View style={styles.card}>
                <AppText variant="h2">{staticQr.value?.merchantName}</AppText>
                <AppText color={colors.muted}>NMID {staticQr.value?.nmid}</AppText>
                <View style={styles.code}><QrCode graphic={graphic} /></View>
                <AppText color={colors.muted}>Pelanggan memasukkan nominal setelah memindai QR.</AppText>
              </View>
              <View style={styles.actions}>
                <View style={styles.action}><Button title="Unduh" variant="outline" disabled={busy} onPress={() => void run(() => exportQr(graphic, true))} /></View>
                <View style={styles.action}><Button title="Bagikan" variant="outline" disabled={busy} onPress={() => void run(() => exportQr(graphic, false))} /></View>
              </View>
            </>
          )}
        </>
      ) : (
        <>
          <AppText variant="h2">Masukkan nominal</AppText>
          <View style={styles.card}>
            <AppText variant="h1" accessibilityLiveRegion="polite">{rupiah(Number(amount))}</AppText>
            <AppText color={Number(amount) > MAX_QRIS_AMOUNT ? colors.danger : colors.muted}>
              Nominal {rupiah(1)}–{rupiah(MAX_QRIS_AMOUNT)}
            </AppText>
          </View>
          <TextField label="Catatan (opsional)" value={note} onChangeText={setNote} maxLength={40} disabled={busy} />
          <View style={styles.keypad}>
            {keys.map((key) => (
              <Pressable key={key} accessibilityRole="button" accessibilityLabel={key === "⌫" ? "Hapus angka" : key}
                disabled={busy} style={({ pressed }) => [styles.key, pressed && { backgroundColor: colors.lime }]}
                onPress={() => setAmount((current) => key === "⌫" ? current.slice(0, -1)
                  : (current + key).replace(/^0+/, "").slice(0, 9))}>
                {key === "⌫" ? <Icon name="del" size={22} /> : <AppText variant="h2">{key}</AppText>}
              </Pressable>
            ))}
          </View>
        </>
      )}
      {busy && <ActivityIndicator color={colors.tealDark} />}
      {error ? <AppText color={colors.danger} accessibilityLiveRegion="polite">{error}</AppText> : null}
    </Screen>
  );
}

function DynamicPayment({ qr, note, onBack, onNew }: { qr: DynamicQr; note: string; onBack: () => void; onNew: () => void }) {
  const [status, setStatus] = useState(qr.status);
  const [now, setNow] = useState(Date.now);
  const [checking, setChecking] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState("");
  const checkingRef = useRef(false);
  const graphic = useQrGraphic(qr.qrString);
  const seconds = Math.max(0, Math.ceil((Date.parse(qr.validityPeriod) - now) / 1000));
  const active = status === "PENDING" && seconds > 0;

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);

  useFocusEffect(useCallback(() => {
    if (status !== "PENDING") return;
    let focused = true;
    async function refresh() {
      try {
        const item = await payments.detail(qr.paymentId);
        if (focused && item.status !== "PENDING") setStatus(item.status);
      } catch {
        // The explicit inquiry action surfaces network errors.
      }
    }
    let timer: ReturnType<typeof setInterval> | undefined;
    void refresh();
    if (active) timer = setInterval(() => void refresh(), 3000);
    return () => { focused = false; clearInterval(timer); };
  }, [active, qr.paymentId, status]));

  async function check(cancel = false) {
    if (checkingRef.current) return;
    checkingRef.current = true;
    setChecking(true);
    setError("");
    try {
      const result = await (cancel ? payments.cancel(qr.paymentId) : payments.inquiry(qr.paymentId));
      setStatus((current) => current === "SUCCESS" ? current : result.status);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      checkingRef.current = false;
      setChecking(false);
    }
  }

  const label = status === "PENDING" && !active ? statusLabel.EXPIRED : statusLabel[status];
  return (
    <Screen title="QRIS Dinamis" back={onBack}>
      <View style={styles.card}>
        <AppText variant="h2" accessibilityLiveRegion="polite">{status === "SUCCESS" ? "Pembayaran berhasil" : label}</AppText>
        <AppText variant="h1">{rupiah(qr.amount)}</AppText>
        {note ? <AppText color={colors.muted}>{note}</AppText> : null}
        {active && graphic && <>
          <View style={styles.code}><QrCode graphic={graphic} /></View>
          <AppText>Berakhir dalam {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</AppText>
        </>}
      </View>
      {status === "SUCCESS" ? (
        <>
          <Button title="Selesai" onPress={() => router.replace("/home")} />
          <Button title="Lihat Detail Transaksi" variant="outline" onPress={() => router.push({ pathname: "/transactions/[id]", params: { id: qr.paymentId } })} />
        </>
      ) : <>
        {(status === "PENDING" || status === "EXPIRED") && <Button title="Cek Pembayaran" variant="outline" disabled={checking} onPress={() => void check()} />}
        {useMock && active && <Button title="Simulasikan Pembayaran" disabled={checking} onPress={() => {
          simulateMockPayment(qr.paymentId);
          void check();
        }} />}
        {active && (confirmCancel ? <>
          <AppText>Pelanggan tidak akan bisa membayar dengan kode ini setelah dibatalkan.</AppText>
          <Button title="Ya, Batalkan QR" variant="outline" disabled={checking} onPress={() => void check(true)} />
          <Button title="Kembali" variant="outline" disabled={checking} onPress={() => setConfirmCancel(false)} />
        </> : <Button title="Batalkan QR" variant="outline" disabled={checking} onPress={() => setConfirmCancel(true)} />)}
        {!active && <Button title="Buat QR Baru" onPress={onNew} />}
      </>}
      {error ? <AppText color={colors.danger}>{error}</AppText> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.borderSoft, borderWidth: 1, borderRadius: 20, padding: 20, alignItems: "center", gap: 8 },
  code: { width: "100%", maxWidth: 280, aspectRatio: 1, marginVertical: 8 },
  actions: { flexDirection: "row", gap: 12 },
  action: { flex: 1 },
  keypad: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 8 },
  key: { width: "31%", minHeight: 52, borderRadius: 12, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
});
