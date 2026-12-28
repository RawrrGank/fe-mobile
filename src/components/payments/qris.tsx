import { useCallback, useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";

import { usePaymentWrites } from "@/hooks/use-mutations";
import { AppText, Button, FlatRow, Keypad, Screen, Segmented, TextField } from "@/components/ui";
import { AmountDisplay, typeAmount } from "@/components/payments/amount-entry";
import { CpmReceive } from "@/components/payments/cpm-receive";
import { DynamicPayment } from "@/components/payments/dynamic-payment";
import { OutletSelect } from "@/components/outlets";
import { useOutlets } from "@/hooks/use-outlets";
import { isCashier, useAuthStore } from "@/store/session-store";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { useOutletStore } from "@/store/outlet-store";
import { usePos } from "@/store/pos-store";
import { StaticQrPanel } from "@/components/payments/static-qr";
import { useApiQuery } from "@/hooks/use-api-query";
import { rupiah } from "@/lib/format";
import { ApiError, useMock } from "@/services/http";
import { DEFAULT_QRIS_LIMITS, payments, type DynamicQr } from "@/services/payments";
import { useActiveQr } from "@/store/active-qr-store";
import { colors } from "@/theme";

import { iPadQrColumn, scanWideColumn, useScanSideBySide } from "./ipad-qr-layout";
import type { QrisTabPanel } from "./qris-tab";

const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Silakan coba lagi.";

type QrisTab = "static" | "amount" | "cpm";

export function Qris({ kasir = false, initialOutletId, startDynamic, initialAmount }: { kasir?: boolean; initialOutletId?: string; startDynamic?: boolean; initialAmount?: string }) {
  const user = useAuthStore((state) => state.user);
  const cashier = isCashier(user);
  const suspended = useMerchantStatus((state) => state.status === "SUSPENDED");
  const posOn = usePos((state) => state.active) === true;
  const dashboardOutletId = useOutletStore((state) => state.selectedOutletId);
  const checkoutOutletId = useOutletStore((state) => state.checkoutOutletId);
  const [selected, select] = useState(initialOutletId ?? (kasir ? checkoutOutletId : dashboardOutletId));
  const { value: outlets, error: outletError, retry } = useOutlets(undefined, !cashier);
  const active = outlets?.filter((outlet) => outlet.status === "ACTIVE");
  const staticId = cashier ? user?.outlet?.id : outlets?.find((outlet) => outlet.id === selected)?.id ?? outlets?.find((outlet) => outlet.isPrimary)?.id;
  // T-8: satu aturan Back. Header dan Back sistem sama-sama kembali ke layar asal.
  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace(kasir ? "/kasir" : "/home");
  };

  const initialTab: QrisTab = startDynamic ? "amount" : "static";
  const [tab, setTab] = useState<QrisTab>(initialTab);
  // Tab yang sudah dibuka tetap terpasang, supaya pindah tab tidak memuat dan menggambar ulang.
  const [opened, setOpened] = useState<QrisTab[]>([initialTab]);
  const [scanning, setScanning] = useState(false);
  const sideBySide = useScanSideBySide();
  const [created, setCreated] = useState<DynamicQr & { note: string }>();
  const [prefill, setPrefill] = useState(initialAmount);
  const backOverride = useRef<(() => void) | null>(null);
  const setBack = useCallback((handler: (() => void) | null) => { backOverride.current = handler; }, []);
  const current = kasir || suspended || (tab === "cpm" && !posOn) ? "static" : tab;
  const changeTab = (next: QrisTab) => {
    setTab(next);
    setOpened((list) => list.includes(next) ? list : [...list, next]);
  };
  const panel = (name: QrisTab): QrisTabPanel => ({ active: current === name, outletId: selected, onOutletChange: select });

  if (created) {
    return <DynamicPayment key={created.paymentId} qr={created} onBack={leave}
      onNew={(sameAmount) => {
        if (sameAmount) useActiveQr.getState().setDraft({ amount: String(created.amount), note: created.note });
        setCreated(undefined);
      }} />;
  }

  return (
    <Screen title="QRIS" scroll={false} contentStyle={scanning && sideBySide ? scanWideColumn : iPadQrColumn} back={() => (backOverride.current ?? leave)()}>
      {!kasir && !suspended && active?.length && !scanning ? (
        <Segmented<QrisTab> value={current} label="Cara menerima pembayaran" onChange={changeTab}
          options={[{ value: "static", label: "Statis" }, { value: "amount", label: "Nominal" }, ...(posOn ? [{ value: "cpm" as const, label: "Pindai QR" }] : [])]} />
      ) : null}
      {useMock && !scanning && <AppText color={colors.muted}>Mode demo · kode QR tidak menerima pembayaran sungguhan</AppText>}
      {opened.includes("static") || current === "static" ? (
        <View style={[styles.panel, current !== "static" && styles.hidden]}>
          <ScrollView style={styles.panel} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            {!cashier ? <OutletSelect items={outlets} value={staticId ?? null} onChange={select} error={outletError} retry={retry} /> : null}
            <AppText variant="h2">QRIS Statis</AppText>
            <StaticQrPanel key={staticId} outletId={staticId} cashier={cashier} />
          </ScrollView>
        </View>
      ) : null}
      {opened.includes("amount") ? (
        <View style={[styles.panel, current !== "amount" && styles.hidden]}>
          <ManualQris tab={{ ...panel("amount"), setBack, leave, onCreated: (qr) => { setPrefill(undefined); setCreated(qr); } }} initialAmount={prefill} />
        </View>
      ) : null}
      {opened.includes("cpm") ? (
        <View style={[styles.panel, current !== "cpm" && styles.hidden]}>
          <CpmReceive tab={{ ...panel("cpm"), setBack, onScanningChange: setScanning }} />
        </View>
      ) : null}
    </Screen>
  );
}

export function ManualQris({ embedded = false, visible = true, canCreate = true, lockedOutletId, initialAmount, tab }: {
  embedded?: boolean;
  canCreate?: boolean;
  visible?: boolean;
  lockedOutletId?: string | null;
  initialAmount?: string;
  /** Diisi saat tampil sebagai tab Nominal di layar QRIS. */
  tab?: QrisTabPanel & {
    setBack: (handler: (() => void) | null) => void;
    leave: () => void;
    onCreated: (qr: DynamicQr & { note: string }) => void;
  };
}) {
  const dashboardOutletId = useOutletStore((state) => state.selectedOutletId);
  const cashier = useAuthStore((state) => isCashier(state.user));
  const posActive = usePos((state) => state.active);
  // Pindai QR pelanggan hanya untuk kasir dan Pemilik yang memakai POS.
  const canScan = cashier || posActive === true;
  const selected = tab ? tab.outletId : dashboardOutletId;
  const { value: active, error: outletError, retry } = useOutlets("ACTIVE", !embedded);
  const outletId = embedded ? lockedOutletId : active?.find((outlet) => outlet.id === selected)?.id ?? (active?.length === 1 ? active[0].id : null);
  // T-8: nominal yang belum dibuatkan QR disimpan sebagai draf sesi (hanya layar Terima Pembayaran).
  const [amount, setAmount] = useState(() => initialAmount ?? (embedded ? "" : useActiveQr.getState().draft.amount));
  const [note, setNote] = useState(() => embedded ? "" : useActiveQr.getState().draft.note);
  const [showNote, setShowNote] = useState(() => !!note);
  const [dynamic, setDynamic] = useState<DynamicQr>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const value = Number(amount);
  const limitRequest = useApiQuery(["payments", "limits"], payments.limits, { staleTime: 60_000 });
  const { min, max } = limitRequest.value ?? DEFAULT_QRIS_LIMITS;
  const overLimit = value > max;
  const invalid = value < min || overLimit;
  const [tried, setTried] = useState(false);
  // Below the minimum and above the maximum already show under the amount.
  const missing = !tried ? undefined : !outletId ? "Pilih outlet dulu." : !value ? "Isi nominal tagihan dulu." : undefined;

  const writes = usePaymentWrites();

  // Back ditahan selama QR sedang dibuat.
  const tabActive = tab?.active;
  const setBack = tab?.setBack;
  const leave = tab?.leave;
  useEffect(() => {
    if (!tabActive || !setBack || !leave) return;
    setBack(() => { if (!locked.current) leave(); });
    return () => setBack(null);
  }, [tabActive, setBack, leave]);

  const changeAmount = (next: string) => {
    setAmount(next);
    if (!embedded) useActiveQr.getState().setDraft({ amount: next });
  };
  const changeNote = (next: string) => {
    setNote(next);
    if (!embedded) useActiveQr.getState().setDraft({ note: next });
  };

  async function create() {
    if (locked.current || !canCreate) return;
    setTried(true);
    if (!outletId || invalid) return;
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
      if (tab) tab.onCreated({ ...created, note: note.trim() });
      else setDynamic(created);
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
      onBack={() => reset()} onNew={reset} kasir={embedded} visible={visible} />;
  }

  const amountBlock = (
    <AmountDisplay value={value} disabled={busy} testID="qris-amount" clearTestID="btn-clear-qris-amount"
      style={embedded && styles.embeddedAmount}
      onClear={() => {
        if (locked.current) return;
        changeAmount("");
        setError("");
      }}>
      {value > 0 && value < min ? <AppText color={colors.danger}>Minimal {rupiah(min)} per transaksi QRIS.</AppText> : null}
      {overLimit && <AppText color={colors.danger}>Maksimal {rupiah(max)} per transaksi QRIS.</AppText>}
    </AmountDisplay>
  );
  const notice = <>
    {!canCreate && <AppText color={colors.muted}>Pembuatan QR nominal untuk akun kasir belum tersedia. Gunakan checkout dari Katalog.</AppText>}
  </>;
  const noteField = embedded || showNote
    ? <TextField label="Catatan (opsional)" value={note} onChangeText={changeNote} placeholder="Contoh: meja 4" maxLength={40} disabled={busy} />
    : <FlatRow icon="edit" title="Tambah catatan" chevron onPress={() => setShowNote(true)} bottomBorder={false} />;
  const keypad = <View style={styles.keypad}><Keypad disabled={busy} onKey={(key) => changeAmount(typeAmount(amount, key))} /></View>;
  const message = error || missing;
  const errorText = message ? <AppText color={colors.danger} accessibilityLiveRegion="polite">{message}</AppText> : null;
  const footer = <Button title="Buat QR" icon="qr" disabled={!canCreate} loading={busy} onPress={() => void create()} testID="btn-create-qr" />;

  if (embedded) return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
        {notice}
        {amountBlock}
        {noteField}
        {keypad}
        {errorText}
      </ScrollView>
      <View style={styles.footer}>
        {footer}
        {canScan ? (
          <Button title="Pindai QR" icon="scan" variant="outline" disabled={!outletId || busy} testID="btn-scan-qr"
            onPress={() => router.push({ pathname: "/qris-cpm", params: { outletId: outletId ?? "", ...(value ? { amount } : {}) } })} />
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );

  return (
    <>
      {!cashier
        ? <OutletSelect items={active} value={outletId ?? null} error={outletError} retry={retry} disabled={busy}
            onChange={(id) => { if (id) tab?.onOutletChange(id); }} />
        : null}
      {notice}
      <View style={styles.middle}>{amountBlock}</View>
      {noteField}
      {errorText}
      {keypad}
      {footer}
    </>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, gap: 14 },
  hidden: { display: "none" },
  scroll: { flexGrow: 1, gap: 14 },
  embeddedAmount: { flexGrow: 1, justifyContent: "center" },
  middle: { flex: 1, justifyContent: "center" },
  form: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 12, gap: 16 },
  footer: { gap: 10, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.divider },
  keypad: { marginHorizontal: -16 },
});
