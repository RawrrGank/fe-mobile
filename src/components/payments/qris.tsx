import { useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";

import { usePaymentWrites } from "@/hooks/use-mutations";
import { AppText, BottomSheet, Button, FlatRow, Icon, Keypad, Screen, SheetOption, TextField, type KeypadKey } from "@/components/ui";
import { DynamicPayment } from "@/components/payments/dynamic-payment";
import { OutletSelect } from "@/components/outlets";
import { useOutlets } from "@/hooks/use-outlets";
import { isCashier, useAuthStore } from "@/store/session-store";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { useOutletStore } from "@/store/outlet-store";
import { exportQr, exportQrPdf } from "@/components/payments/export-qr";
import { QrCode, useQrGraphic } from "@/components/payments/qr-code";
import { useApiQuery } from "@/hooks/use-api-query";
import { rupiah } from "@/lib/format";
import { simulateMockStaticPayment } from "@/mocks/payments";
import { ApiError, useMock } from "@/services/http";
import { DEFAULT_QRIS_LIMITS, downloadStaticQrPdf, payments, type DynamicQr } from "@/services/payments";
import { useActiveQr } from "@/store/active-qr-store";
import { colors } from "@/theme";

import { iPadQrColumn, useIPadQrFrame } from "./ipad-qr-layout";

const STATIC_DEMO_AMOUNT = 22_000;
const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Silakan coba lagi.";

export function Qris({ kasir = false, initialOutletId, startDynamic, initialAmount }: { kasir?: boolean; initialOutletId?: string; startDynamic?: boolean; initialAmount?: string }) {
  const user = useAuthStore((state) => state.user);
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
  const staticQr = useApiQuery(["payments", "static-qr", staticId], () => payments.staticQr(staticId!), { enabled: !!staticId });
  const graphic = useQrGraphic(staticQr.value?.qrString);
  const qrFrame = useIPadQrFrame(280, 74);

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

  // T-8: satu aturan Back. Header dan Back sistem sama-sama kembali ke layar asal.
  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace(kasir ? "/kasir" : "/home");
  };

  if (mode === "amount" && !suspended) return <ManualQris onBack={leave} initialOutletId={activeId} initialAmount={initialAmount} />;

  return (
    <Screen title="QRIS" back={() => {
      if (locked.current) return;
      leave();
    }}
      contentStyle={iPadQrColumn}
      footer={!kasir && !suspended ? <Button title="Terima Pembayaran" style={iPadQrColumn} disabled={busy || !active?.length} onPress={() => setMode("amount")} /> : undefined}>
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
            <View style={[styles.code, qrFrame]}><QrCode graphic={graphic} /></View>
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

const digits = (current: string, key: KeypadKey) => {
  if (key === "del") return current.slice(0, -1);
  const next = (current + key).replace(/^0+/, "");
  return next.length <= 9 ? next : current;
};

export function ManualQris({ embedded = false, visible = true, canCreate = true, onBack, initialOutletId, lockedOutletId, initialAmount }: {
  embedded?: boolean;
  canCreate?: boolean;
  visible?: boolean;
  onBack?: () => void;
  initialOutletId?: string | null;
  lockedOutletId?: string | null;
  initialAmount?: string;
}) {
  const dashboardOutletId = useOutletStore((state) => state.selectedOutletId);
  const [selected, select] = useState(initialOutletId ?? dashboardOutletId);
  const { value: active, error: outletError, retry } = useOutlets("ACTIVE", !embedded);
  const outletId = embedded ? lockedOutletId : active?.find((outlet) => outlet.id === selected)?.id ?? (active?.length === 1 ? active[0].id : null);
  // T-8: nominal yang belum dibuatkan QR disimpan sebagai draf sesi (hanya layar Terima Pembayaran).
  const [amount, setAmount] = useState(() => initialAmount ?? (embedded ? "" : useActiveQr.getState().draft.amount));
  const [note, setNote] = useState(() => embedded ? "" : useActiveQr.getState().draft.note);
  const [showNote, setShowNote] = useState(() => !!note);
  const [outletSheet, setOutletSheet] = useState(false);
  const [dynamic, setDynamic] = useState<DynamicQr>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const value = Number(amount);
  const limitRequest = useApiQuery(["payments", "limits"], payments.limits, { staleTime: 60_000 });
  const { min, max } = limitRequest.value ?? DEFAULT_QRIS_LIMITS;
  const overLimit = value > max;
  const invalid = value < min || overLimit;

  const writes = usePaymentWrites();

  const changeAmount = (next: string) => {
    setAmount(next);
    if (!embedded) useActiveQr.getState().setDraft({ amount: next });
  };
  const changeNote = (next: string) => {
    setNote(next);
    if (!embedded) useActiveQr.getState().setDraft({ note: next });
  };

  async function create() {
    if (locked.current || !canCreate || !outletId || invalid) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      const created = await writes.create(value, note.trim() || undefined, outletId);
      useActiveQr.getState().add({
        paymentId: created.paymentId, outlet: created.outlet, amount: created.amount,
        qrString: created.qrString, validityPeriod: created.validityPeriod, note: note.trim() || undefined,
      });
      if (!embedded) useActiveQr.getState().clearDraft();
      setDynamic(created);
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

  function reset(sameAmount = false) {
    setDynamic(undefined);
    if (sameAmount) return;
    setAmount("");
    setNote("");
    setShowNote(false);
  }

  if (dynamic) {
    return <DynamicPayment key={dynamic.paymentId} qr={{ ...dynamic, note: note.trim() }}
      onBack={embedded ? () => reset() : onBack ?? (() => reset())} onNew={reset} kasir={embedded} visible={visible} />;
  }

  const current = active?.find((outlet) => outlet.id === outletId);
  const outletRow = embedded ? null : outletError ? (
    <FlatRow dot={colors.danger} title={outletError} link="Coba lagi" onPress={retry} />
  ) : !active ? <ActivityIndicator accessibilityLabel="Memuat outlet" /> : !active.length ? (
    <FlatRow dot={colors.danger} title="Belum ada outlet aktif" />
  ) : (
    <FlatRow icon="store" title={current ? `Outlet ${current.name}` : "Pilih outlet"}
      link={active.length > 1 ? (current ? "Ganti" : "Pilih") : undefined}
      onPress={active.length > 1 ? () => setOutletSheet(true) : undefined} disabled={busy} testID="row-qris-outlet" />
  );

  const amountBlock = (
    <View style={[styles.amount, embedded && styles.embeddedAmount]}>
      <AppText color={colors.muted}>Nominal tagihan</AppText>
      <View style={styles.amountRow}>
        <AppText variant="amount" style={styles.bigAmount} color={value ? colors.ink : colors.placeholder}
          adjustsFontSizeToFit numberOfLines={1} accessibilityLiveRegion="polite" testID="qris-amount">
          {rupiah(value)}
        </AppText>
        {amount ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Hapus nominal"
            accessibilityState={{ disabled: busy }} disabled={busy}
            style={({ pressed }) => [styles.clearAmount, pressed && { backgroundColor: colors.dangerBg }]}
            testID="btn-clear-qris-amount" onPress={() => {
              if (locked.current) return;
              changeAmount("");
              setError("");
            }}>
            <Icon name="x" size={24} strokeWidth={3.25} color={busy ? colors.placeholder : colors.danger} />
          </Pressable>
        ) : <View style={styles.clearAmount} />}
      </View>
      {value > 0 && value < min ? <AppText color={colors.danger}>Minimal {rupiah(min)} per transaksi QRIS.</AppText> : null}
      {overLimit && <AppText color={colors.danger}>Maksimal {rupiah(max)} per transaksi QRIS.</AppText>}
    </View>
  );
  const notice = <>
    {!canCreate && <AppText color={colors.muted}>Pembuatan QR nominal untuk akun kasir belum tersedia. Gunakan checkout dari Katalog.</AppText>}
    {useMock && !embedded && <AppText color={colors.muted}>Mode demo · kode QR tidak menerima pembayaran sungguhan</AppText>}
  </>;
  const noteField = embedded || showNote
    ? <TextField label="Catatan (opsional)" value={note} onChangeText={changeNote} placeholder="Contoh: meja 4" maxLength={40} disabled={busy} />
    : <FlatRow icon="edit" title="Tambah catatan" chevron onPress={() => setShowNote(true)} bottomBorder={false} />;
  const keypad = <View style={styles.keypad}><Keypad disabled={busy} onKey={(key) => changeAmount(digits(amount, key))} /></View>;
  const errorText = error ? <AppText color={colors.danger} accessibilityLiveRegion="polite">{error}</AppText> : null;
  const footer = <Button title="Buat QR" icon="qr" disabled={!canCreate || !outletId || invalid} loading={busy} onPress={() => void create()} testID="btn-create-qr" />;

  const sheet = (
    <BottomSheet visible={outletSheet} onClose={() => setOutletSheet(false)} title="Pilih outlet">
      {active?.map((outlet) => (
        <SheetOption key={outlet.id} label={`${outlet.name} · ${outlet.code}`} selected={outlet.id === outletId}
          onPress={() => { select(outlet.id); setOutletSheet(false); }} />
      ))}
    </BottomSheet>
  );

  return embedded ? (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
        {notice}
        {amountBlock}
        {noteField}
        {keypad}
        {errorText}
      </ScrollView>
      <View style={styles.footer}>{footer}</View>
    </KeyboardAvoidingView>
  ) : (
    <Screen title="Terima Pembayaran" scroll={false} back={() => { if (!locked.current) onBack?.(); }} footer={footer}>
      {outletRow}
      {notice}
      <View style={styles.middle}>{amountBlock}</View>
      {noteField}
      {errorText}
      {keypad}
      {sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  amount: { gap: 4, alignItems: "center" },
  amountRow: { flexDirection: "row", alignItems: "center", maxWidth: "100%", paddingStart: 44 },
  clearAmount: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 22 },
  embeddedAmount: { flexGrow: 1, justifyContent: "center" },
  bigAmount: { fontSize: 40, lineHeight: 50, flexShrink: 1, textAlign: "center" },
  middle: { flex: 1, justifyContent: "center" },
  form: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 12, gap: 16 },
  footer: { paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.divider },
  card: { backgroundColor: colors.surface, borderColor: colors.borderSoft, borderWidth: 1, borderRadius: 20, padding: 20, alignItems: "center", gap: 8 },
  code: { width: "100%", maxWidth: 280, aspectRatio: 1, marginVertical: 8 },
  actions: { flexDirection: "row", gap: 12 },
  action: { flex: 1 },
  keypad: { marginHorizontal: -16 },
});
