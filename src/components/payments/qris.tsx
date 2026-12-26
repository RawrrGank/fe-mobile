import { Fragment, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Animated, KeyboardAvoidingView, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";

import { usePaymentWrites } from "@/hooks/use-mutations";
import { AppText, BottomSheet, Button, FlatRow, Keypad, Screen, Segmented, SheetOption, TextField } from "@/components/ui";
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

import { TabContent } from "./tab-content";
import { iPadQrColumn } from "./ipad-qr-layout";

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
  const activeId = active?.find((outlet) => outlet.id === selected)?.id ?? (active?.length === 1 ? active[0].id : null);
  // T-8: satu aturan Back. Header dan Back sistem sama-sama kembali ke layar asal.
  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace(kasir ? "/kasir" : "/home");
  };

  const [tab, setTab] = useState<QrisTab>(startDynamic ? "amount" : "static");
  const [position] = useState(() => new Animated.Value(startDynamic ? 1 : 0));
  const [width, setWidth] = useState(0);
  const current = kasir || suspended || (tab === "cpm" && !posOn) ? "static" : tab;
  // Tab hanya mengganti isi layar ini, tanpa membuka layar baru.
  const tabs = !kasir && !suspended && active?.length ? (
    <Segmented<QrisTab> value={current} label="Cara menerima pembayaran" onChange={setTab} slide={{ position, width, setWidth }}
      options={[{ value: "static", label: "Statis" }, { value: "amount", label: "Nominal" }, ...(posOn ? [{ value: "cpm" as const, label: "Pindai QR" }] : [])]} />
  ) : null;

  if (current === "amount") {
    return <ManualQris tabs={tabs} onBack={leave} initialOutletId={selected} initialAmount={initialAmount} onOutletChange={select} />;
  }
  if (current === "cpm") {
    return <CpmReceive tabs={tabs} initialOutletId={activeId ?? undefined} onOutletChange={select} />;
  }

  return (
    <Screen title="QRIS" back={leave}
      contentStyle={iPadQrColumn}>
      {tabs}
      <TabContent>
        {useMock && <AppText color={colors.muted}>Mode demo · kode QR tidak menerima pembayaran sungguhan</AppText>}
        {!cashier ? <OutletSelect items={outlets} value={staticId ?? null} onChange={select} error={outletError} retry={retry} /> : null}
        <AppText variant="h2">QRIS Statis</AppText>
        <StaticQrPanel key={staticId} outletId={staticId} cashier={cashier} />
      </TabContent>
    </Screen>
  );
}

export function ManualQris({ embedded = false, visible = true, canCreate = true, onBack, initialOutletId, lockedOutletId, initialAmount, tabs, onOutletChange }: {
  embedded?: boolean;
  canCreate?: boolean;
  visible?: boolean;
  onBack?: () => void;
  initialOutletId?: string | null;
  lockedOutletId?: string | null;
  initialAmount?: string;
  /** Diisi saat tampil sebagai tab di layar QRIS. */
  tabs?: ReactNode;
  onOutletChange?: (id: string) => void;
}) {
  const dashboardOutletId = useOutletStore((state) => state.selectedOutletId);
  const cashier = useAuthStore((state) => isCashier(state.user));
  const posActive = usePos((state) => state.active);
  // Pindai QR pelanggan hanya untuk kasir dan Pemilik yang memakai POS.
  const canScan = cashier || posActive === true;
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
  const [tried, setTried] = useState(false);
  // Below the minimum and above the maximum already show under the amount.
  const missing = !tried ? undefined : !outletId ? "Pilih outlet dulu." : !value ? "Isi nominal tagihan dulu." : undefined;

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
    {useMock && !embedded && <AppText color={colors.muted}>Mode demo · kode QR tidak menerima pembayaran sungguhan</AppText>}
  </>;
  const noteField = embedded || showNote
    ? <TextField label="Catatan (opsional)" value={note} onChangeText={changeNote} placeholder="Contoh: meja 4" maxLength={40} disabled={busy} />
    : <FlatRow icon="edit" title="Tambah catatan" chevron onPress={() => setShowNote(true)} bottomBorder={false} />;
  const keypad = <View style={styles.keypad}><Keypad disabled={busy} onKey={(key) => changeAmount(typeAmount(amount, key))} /></View>;
  const message = error || missing;
  const errorText = message ? <AppText color={colors.danger} accessibilityLiveRegion="polite">{message}</AppText> : null;
  const footer = <Button title="Buat QR" icon="qr" disabled={!canCreate} loading={busy} onPress={() => void create()} testID="btn-create-qr" />;

  const sheet = (
    <BottomSheet visible={outletSheet} onClose={() => setOutletSheet(false)} title="Pilih outlet">
      {active?.map((outlet) => (
        <SheetOption key={outlet.id} label={`${outlet.name} · ${outlet.code}`} selected={outlet.id === outletId}
          onPress={() => { select(outlet.id); onOutletChange?.(outlet.id); setOutletSheet(false); }} />
      ))}
    </BottomSheet>
  );

  const inTab = tabs !== undefined;
  const Content = inTab ? TabContent : Fragment;

  return embedded ? (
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
  ) : (
    <Screen title={tabs !== undefined ? "QRIS" : "Terima Pembayaran"} scroll={false} back={() => { if (!locked.current) onBack?.(); }} footer={footer}
      contentStyle={iPadQrColumn}>
      {tabs}
      <Content>
        {inTab && !cashier
          ? <OutletSelect items={active} value={outletId ?? null} error={outletError} retry={retry} disabled={busy}
              onChange={(id) => { if (!id) return; select(id); onOutletChange?.(id); }} />
          : outletRow}
        {notice}
        <View style={styles.middle}>{amountBlock}</View>
        {noteField}
        {errorText}
        {keypad}
      </Content>
      {sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  embeddedAmount: { flexGrow: 1, justifyContent: "center" },
  middle: { flex: 1, justifyContent: "center" },
  form: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 12, gap: 16 },
  footer: { gap: 10, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.divider },
  keypad: { marginHorizontal: -16 },
});
