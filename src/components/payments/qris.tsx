import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { router, useFocusEffect } from "expo-router";

import { AppText, Button, Icon, Screen, TextField } from "@/components/ui";
import { OutletSelect } from "@/components/outlets";
import { useOutlets } from "@/hooks/use-outlets";
import { isCashier, useSession } from "@/store/session-store";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { useOutletStore } from "@/store/outlet-store";
import { exportQr, exportQrPdf } from "@/components/payments/export-qr";
import { QrCode, useQrGraphic } from "@/components/payments/qr-code";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { rupiah } from "@/lib/format";
import { simulateMockPayment, simulateMockStaticPayment } from "@/mocks/payments";
import { ApiError, useMock } from "@/services/http";
import { DEFAULT_QRIS_LIMITS, downloadStaticQrPdf, payments, statusLabel, type DynamicQr } from "@/services/payments";
import { colors } from "@/theme";

const STATIC_DEMO_AMOUNT = 22_000;
const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "⌫"];
const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Silakan coba lagi.";

export function Qris({ kasir = false, initialOutletId, startDynamic }: { kasir?: boolean; initialOutletId?: string; startDynamic?: boolean }) {
  const user = useSession((state) => state.user);
  const cashier = isCashier(user);
  const suspended = useMerchantStatus((state) => state.status === "SUSPENDED");
  const dashboardOutletId = useOutletStore((state) => state.selectedOutletId);
  const checkoutOutletId = useOutletStore((state) => state.checkoutOutletId);
  const [selected, select] = useState(initialOutletId ?? (kasir ? checkoutOutletId : dashboardOutletId));
  const { value: outlets, error: outletError, retry } = useOutlets(undefined, !cashier);
  const active = outlets?.filter((outlet) => outlet.status === "ACTIVE");
  const staticId = cashier ? user?.outlet?.id : outlets?.find((outlet) => outlet.id === selected)?.id ?? outlets?.find((outlet) => outlet.isPrimary)?.id;
  const activeId = active?.find((outlet) => outlet.id === selected)?.id ?? (active?.length === 1 ? active[0].id : null);
  const [mode, setMode] = useState<"static" | "amount">(startDynamic ? "amount" : "static");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const load = useCallback(() => staticId ? payments.staticQr(staticId) : Promise.resolve(undefined), [staticId]);
  const staticQr = usePaymentRequest(load);
  const graphic = useQrGraphic(staticQr.value?.qrString);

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

  if (mode === "amount" && !suspended) return <ManualQris onBack={openStatic} initialOutletId={activeId} />;

  return (
    <Screen title="QRIS" back={() => {
      if (locked.current) return;
      if (router.canGoBack()) router.back();
      else router.replace(kasir ? "/kasir" : "/home");
    }}
      footer={!kasir && !suspended ? <Button title="Buat QRIS Dinamis" disabled={busy || !active?.length} onPress={() => setMode("amount")} /> : undefined}>
      {useMock && <AppText color={colors.muted}>Mode demo · kode QR tidak menerima pembayaran sungguhan</AppText>}
      {!cashier ? <OutletSelect items={outlets} value={staticId ?? null} onChange={select} error={outletError} retry={retry} disabled={busy} /> : null}
      <AppText variant="h2">QRIS Statis</AppText>
      {staticQr.error ? <>
        <AppText>{staticQr.error}</AppText>
        <Button title="Coba Lagi" variant="outline" onPress={staticQr.retry} />
      </> : !graphic ? staticId ? <ActivityIndicator color={colors.tealDark} /> : null : (
        <>
          <View style={styles.card}>
            <AppText variant="h2">{staticQr.value?.displayNameQris}</AppText>
            <AppText>{staticQr.value?.outlet?.name}</AppText>
            <AppText color={colors.muted}>NMID {staticQr.value?.nmid}</AppText>
            <View style={styles.code}><QrCode graphic={graphic} /></View>
            <AppText color={colors.muted}>Pelanggan memasukkan nominal setelah memindai QR.</AppText>
          </View>
          <View style={styles.actions}>
            <View style={styles.action}><Button title="Unduh" variant="outline" disabled={busy} onPress={() => void run(() => exportQr(graphic, true))} /></View>
            <View style={styles.action}><Button title="Bagikan" variant="outline" disabled={busy} onPress={() => void run(() => exportQr(graphic, false))} /></View>
          </View>
          {useMock && !cashier && staticId ? (
            <Button title={`Simulasikan pembayaran ${rupiah(STATIC_DEMO_AMOUNT)}`} variant="outline"
              onPress={() => simulateMockStaticPayment(staticId, STATIC_DEMO_AMOUNT)} />
          ) : null}
          {!useMock && !cashier && staticId ? <Button title="PDF siap cetak" variant="outline" disabled={busy}
            onPress={() => void run(async () => exportQrPdf(await downloadStaticQrPdf(staticId)))} /> : null}
        </>
      )}
      {busy && <ActivityIndicator color={colors.tealDark} />}
      {error ? <AppText color={colors.danger} accessibilityLiveRegion="polite">{error}</AppText> : null}
    </Screen>
  );
}

export function ManualQris({ embedded = false, visible = true, canCreate = true, onBack, initialOutletId, lockedOutletId }: {
  embedded?: boolean;
  canCreate?: boolean;
  visible?: boolean;
  onBack?: () => void;
  initialOutletId?: string | null;
  lockedOutletId?: string | null;
}) {
  const dashboardOutletId = useOutletStore((state) => state.selectedOutletId);
  const [selected, select] = useState(initialOutletId ?? dashboardOutletId);
  const { value: active, error: outletError, retry } = useOutlets("ACTIVE", !embedded);
  const outletId = embedded ? lockedOutletId : active?.find((outlet) => outlet.id === selected)?.id ?? (active?.length === 1 ? active[0].id : null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [dynamic, setDynamic] = useState<DynamicQr>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const value = Number(amount);
  const limitRequest = usePaymentRequest(payments.limits);
  const { min, max } = limitRequest.value ?? DEFAULT_QRIS_LIMITS;
  const overLimit = value > max;
  const invalid = value < min || overLimit;

  async function create() {
    if (locked.current || !canCreate || !outletId || invalid) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      setDynamic(await payments.create(value, note.trim() || undefined, outletId));
    } catch (failure) {
      if (failure instanceof ApiError && ["OUTLET_INACTIVE", "OUTLET_NOT_FOUND"].includes(failure.code ?? "")) {
        useOutletStore.getState().invalidate();
        setError("Outlet tidak tersedia. Pilih outlet aktif.");
      } else {
        setError(errorMessage(failure));
      }
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  function reset() {
    setDynamic(undefined);
    setAmount("");
    setNote("");
  }

  if (dynamic) {
    return <DynamicPayment key={dynamic.paymentId} qr={dynamic} note={note.trim()}
      onBack={embedded ? reset : onBack ?? reset} onNew={reset} kasir={embedded} visible={visible} />;
  }

  const body = (
    <>
      {!embedded ? <OutletSelect items={active} value={outletId ?? null} onChange={select} error={outletError} retry={retry} disabled={busy} /> : null}
      {!canCreate && <AppText color={colors.muted}>Pembuatan QR nominal untuk akun kasir belum tersedia. Gunakan checkout dari Katalog.</AppText>}
      {useMock && !embedded && <AppText color={colors.muted}>Mode demo · kode QR tidak menerima pembayaran sungguhan</AppText>}
      <View style={styles.amount}>
        <AppText variant="bodyStrong">Nominal tagihan</AppText>
        <AppText variant="amount" color={value ? colors.ink : colors.placeholder} accessibilityLiveRegion="polite">{rupiah(value)}</AppText>
        {value > 0 && value < min ? <AppText color={colors.danger}>Minimal {rupiah(min)} per transaksi QRIS.</AppText> : null}
        {overLimit && <AppText color={colors.danger}>Maksimal {rupiah(max)} per transaksi QRIS.</AppText>}
      </View>
      <TextField label="Catatan (opsional)" value={note} onChangeText={setNote} placeholder="Contoh: meja 4" maxLength={40} disabled={busy} />
      {embedded && <View style={{ flexGrow: 1 }} />}
      <View style={styles.keypad}>
        {keys.map((key) => (
          <Pressable key={key} accessibilityRole="button" accessibilityLabel={key === "⌫" ? "Hapus angka" : key}
            disabled={busy} style={({ pressed }) => [
              styles.key,
              !embedded && styles.boxedKey,
              pressed && (embedded ? styles.plainKeyPressed : styles.boxedKeyPressed),
            ]}
            onPress={() => setAmount((current) => {
              if (key === "⌫") return current.slice(0, -1);
              const next = (current + key).replace(/^0+/, "");
              return next.length <= 9 ? next : current;
            })}>
            {key === "⌫" ? <Icon name="del" size={22} /> : <AppText variant="h2">{key}</AppText>}
          </Pressable>
        ))}
      </View>
      {error ? <AppText color={colors.danger} accessibilityLiveRegion="polite">{error}</AppText> : null}
    </>
  );
  const footer = <Button title="Buat QR" icon="qr" disabled={!canCreate || !outletId || invalid} loading={busy} onPress={() => void create()} />;
  return embedded ? (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>{body}</ScrollView>
      <View style={styles.footer}>{footer}</View>
    </KeyboardAvoidingView>
  ) : (
    <Screen title="QRIS Dinamis" back={() => { if (!locked.current) onBack?.(); }} footer={footer}>{body}</Screen>
  );
}

function DynamicPayment({ qr, note, onBack, onNew, kasir, visible }: { qr: DynamicQr; note: string; onBack: () => void; onNew: () => void; kasir: boolean; visible: boolean }) {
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
    if (!active || !visible) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active, visible]);

  useFocusEffect(useCallback(() => {
    if (!visible || status !== "PENDING") return;
    let focused = true;
    async function refresh() {
      try {
        const item = await payments.detail(qr.paymentId);
        if (focused && item.status !== "PENDING") setStatus(item.status);
      } catch {
        // The explicit inquiry action surfaces network errors.
      }
    }
    let running = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    void refresh().finally(() => { running = false; });
    if (active) timer = setInterval(() => {
      if (running) return;
      running = true;
      void refresh().finally(() => { running = false; });
    }, 1500);
    return () => { focused = false; clearInterval(timer); };
  }, [active, qr.paymentId, status, visible]));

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
      {useMock && kasir && <AppText color={colors.muted}>Mode demo · kode QR tidak menerima pembayaran sungguhan</AppText>}
      <View style={styles.card}>
        <AppText variant="h2" accessibilityLiveRegion="polite">{status === "SUCCESS" ? "Pembayaran berhasil" : label}</AppText>
        <AppText variant="h1">{rupiah(qr.amount)}</AppText>
        {qr.outlet ? <AppText>{qr.outlet.name} · {qr.outlet.code}</AppText> : null}
        {note ? <AppText color={colors.muted}>{note}</AppText> : null}
        {active && graphic && <>
          <View style={styles.code}><QrCode graphic={graphic} /></View>
          <AppText>Berakhir dalam {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</AppText>
        </>}
      </View>
      {status === "SUCCESS" ? (
        <>
          <Button title="Selesai" onPress={kasir ? onBack : () => router.replace("/home")} />
          {!kasir && <Button title="Lihat Detail Transaksi" variant="outline" onPress={() => router.push({ pathname: "/transactions/[id]", params: { id: qr.paymentId } })} />}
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
  amount: { gap: 4 },
  form: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 12, gap: 16 },
  footer: { paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.divider },
  card: { backgroundColor: colors.surface, borderColor: colors.borderSoft, borderWidth: 1, borderRadius: 20, padding: 20, alignItems: "center", gap: 8 },
  code: { width: "100%", maxWidth: 280, aspectRatio: 1, marginVertical: 8 },
  actions: { flexDirection: "row", gap: 12 },
  action: { flex: 1 },
  keypad: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 8 },
  key: { width: "31%", minHeight: 52, alignItems: "center", justifyContent: "center" },
  boxedKey: { borderRadius: 12, backgroundColor: colors.surface },
  plainKeyPressed: { opacity: 0.6 },
  boxedKeyPressed: { backgroundColor: colors.lime },
});
