import { randomUUID } from "expo-crypto";
import { Redirect, router, useIsFocused } from "expo-router";
import { useLayoutEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { usePaymentWrites } from "@/hooks/use-mutations";
import { OutletSelect } from "@/components/outlets";
import { AmountDisplay, typeAmount } from "@/components/payments/amount-entry";
import { iPadQrColumn, scanWideColumn, useScanSideBySide } from "@/components/payments/ipad-qr-layout";
import type { QrisTabPanel } from "@/components/payments/qris-tab";
import { CpmScanLayout } from "@/components/payments/cpm-scan-layout";
import { CpmConfirm, CpmSummary } from "@/components/payments/cpm-confirm";
import { AppText, Button, FlatRow, Keypad, Notice, Screen } from "@/components/ui";
import { useOutlets } from "@/hooks/use-outlets";
import { useApiQuery } from "@/hooks/use-api-query";
import { errorMessage } from "@/lib/errors";
import { onlyDigits, rupiah } from "@/lib/format";
import { ApiError, useMock } from "@/services/http";
import { cpmAttempt } from "@/services/cpm-attempt";
import { payments } from "@/services/payments";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { useOutletStore } from "@/store/outlet-store";
import { colors } from "@/theme";
import { isCashier, useAuthStore } from "@/store/session-store";

export function CpmReceive({ initialOutletId, resume, initialAmount, tab }: {
  initialOutletId?: string;
  resume?: string;
  initialAmount?: string;
  /** Diisi saat tampil sebagai tab di layar QRIS. */
  tab?: QrisTabPanel & {
    setBack: (handler: (() => void) | null) => void;
    onScanningChange: (scanning: boolean) => void;
  };
}) {
  const user = useAuthStore((state) => state.user);
  const cashier = isCashier(user);
  const userId = user?.id;
  const suspended = useMerchantStatus((state) => state.status === "SUSPENDED");
  const selectedOutlet = useOutletStore((state) => state.selectedOutletId);
  const focused = useIsFocused();
  const { value: outlets, error: outletError, retry } = useOutlets("ACTIVE", !!user && !cashier);
  const { value: limits, error: limitsError, retry: retryLimits } = useApiQuery(["payments", "limits"], payments.limits, { staleTime: 60_000 });
  const { value: previous, error: attemptError, retry: reloadAttempt } = useApiQuery(["cpm-attempt", userId],
    () => !useMock && userId ? cpmAttempt.read(userId) : Promise.resolve(null));
  const [ownOutletId, setOutletId] = useState<string | null>(initialOutletId ?? selectedOutlet);
  const [amount, setAmount] = useState(() => onlyDigits(initialAmount ?? "").slice(0, 9));
  const [scanning, setScanning] = useState(false);
  const [qrContent, setQrContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [tried, setTried] = useState(false);
  const locked = useRef(false);
  const writes = usePaymentWrites();
  const sideBySide = useScanSideBySide();

  // Layar QRIS menyembunyikan tab selama memindai, dan Back menutup kamera lebih dulu.
  const tabActive = tab?.active;
  const setBack = tab?.setBack;
  const onScanningChange = tab?.onScanningChange;
  const covered = scanning || !!qrContent;
  useLayoutEffect(() => {
    if (!tabActive || !setBack || !onScanningChange) return;
    onScanningChange(covered);
    setBack(busy ? () => undefined : scanning ? () => { setScanning(false); setQrContent(""); } : null);
    return () => setBack(null);
  }, [tabActive, setBack, onScanningChange, covered, scanning, busy]);

  if (!user) return <Redirect href="/login" />;
  if (user.merchantAccess === false) return <Redirect href="/onboarding/status" />;
  if (cashier && user.mustChangePassword) return <Redirect href="/change-password" />;

  if (previous && previous.id !== resume) return <Redirect href={{ pathname: "/qris-cpm/[id]", params: { id: previous.id } }} />;
  const selected = previous?.outletId ?? (tab ? tab.outletId : ownOutletId);
  const outlet = cashier ? user.outlet : outlets?.find((item) => item.id === selected) ?? (!previous && outlets?.length === 1 ? outlets[0] : undefined);
  const value = previous?.amount ?? Number(amount);
  const max = limits?.cpmMax;
  const valid = previous !== undefined && !!limits && max != null && !!outlet
    && (!previous || previous.outletId === outlet.id) && Number.isSafeInteger(value) && value >= limits.min && value <= max && !suspended;
  // Only what the user can fix; loading and server problems have their own notices.
  const problem = !tried || previous || !limits || max == null ? undefined
    : !outlet ? "Pilih outlet dulu."
    : !value ? "Isi nominal dulu." : undefined;
  const start = (action: () => void) => () => {
    setTried(true);
    if (valid) action();
  };
  // Kamera atau hasil scan sedang tampil: form diringkas supaya pratinjau kamera lega.
  const compact = scanning || !!qrContent;
  const closeScanner = () => { setScanning(false); setQrContent(""); };
  const confirm = async () => {
    if (locked.current || !valid || !qrContent) return;
    locked.current = true;
    setBusy(true);
    setFailure("");
    let savedId: string | undefined;
    try {
      if (!useMock) {
        if (!user.id) throw new Error("Masuk kembali sebelum memproses pembayaran.");
        const attempt = { id: previous?.id ?? randomUUID(), amount: value, outletId: outlet.id };
        await cpmAttempt.save(user.id, attempt);
        savedId = attempt.id;
      }
      if (useAuthStore.getState().user?.id !== userId) return;
      const result = await writes.createCpm({ amount: value, qrContent, outletId: cashier ? undefined : outlet.id, requestId: savedId });
      if (useAuthStore.getState().user?.id === userId) router.replace({ pathname: "/qris-cpm/[id]", params: { id: result.id } });
    } catch (error) {
      if (useAuthStore.getState().user?.id !== userId) return;
      if (savedId && user.id && (!(error instanceof ApiError) || error.status >= 500 || previous)) {
        router.replace({ pathname: "/qris-cpm/[id]", params: { id: savedId } });
        return;
      }
      if (savedId && user.id) {
        await cpmAttempt.clear(user.id, savedId).catch(() => undefined);
        reloadAttempt();
      }
      closeScanner();
      setFailure(errorMessage(error));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  const amountHint = !limits || max == null ? null
    : value > 0 && value < limits.min ? <AppText color={colors.danger}>Minimal {rupiah(limits.min)} per transaksi QRIS.</AppText>
    : value > max ? <AppText color={colors.danger}>Maksimal {rupiah(max)} per transaksi QRIS.</AppText>
    : <AppText variant="caption" color={colors.muted}>Maksimal {rupiah(max)}</AppText>;
  const unavailable = !limits || max == null || suspended;
  const footer = compact ? undefined : (
    <>
      {problem ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">{problem}</AppText> : null}
      <Button title="Buka kamera" icon="scan" disabled={unavailable} onPress={start(() => { setFailure(""); setScanning(true); })} />
      {useMock ? <Button title="Pakai QR demo" variant="outline" disabled={unavailable} onPress={start(() => setQrContent("DEMO-CPM-SUCCESS"))} /> : null}
    </>
  );

  const notices = (
    <>
    {attemptError || limitsError ? <Button title="Coba muat ulang" variant="outline" onPress={() => { reloadAttempt(); retryLimits(); }} /> : null}
    {limits && max == null ? <Notice tone="warn">Pindai QR pelanggan belum tersedia di server ini.</Notice> : null}
    {previous && !valid && limits ? <Notice tone="warn">Pembayaran ini harus dipulihkan dari outlet asal dengan batas nominal yang berlaku.</Notice> : null}
    {suspended ? <Notice tone="warn">Merchant sedang dinonaktifkan sementara.</Notice> : null}
    {failure ? <Notice tone="warn">{failure}</Notice> : null}
    </>
  );

  const body = compact ? (
    <CpmScanLayout
      info={<>
        <CpmSummary outletName={outlet?.name} amount={value} onEdit={closeScanner} disabled={busy} />
        {notices}
      </>}
      camera={scanning && focused}
      detected={!!qrContent}
      onScan={setQrContent}
      confirm={qrContent ? (
        <CpmConfirm busy={busy} disabled={!valid}
          onConfirm={() => void confirm()} onRescan={() => { setQrContent(""); setScanning(true); }} />
      ) : null}
    />
  ) : (
    <>
    {cashier ? <FlatRow icon="store" title={outlet ? `Outlet ${outlet.name}` : "Outlet kasir belum tersedia"} /> : (
      <OutletSelect items={outlets} value={outlet?.id ?? null} onChange={(id) => { setOutletId(id); if (id) tab?.onOutletChange(id); }}
        error={outletError} retry={retry} disabled={busy || !!previous} />
    )}
    <View style={styles.middle}>
      <AmountDisplay value={value} disabled={busy} testID="cpm-amount" onClear={previous ? undefined : () => setAmount("")} />
    </View>
    {/* Setinggi baris "Tambah catatan" di tab Nominal, supaya nominal tidak loncat antar tab. */}
    <View style={styles.hint}>{amountHint}</View>
    {notices}
    <View style={styles.keypad}>
      <Keypad disabled={busy || !!previous} onKey={(key) => setAmount((current) => typeAmount(current, key))} />
    </View>
    </>
  );

  if (tab) return (
    <>
      {compact
        ? <ScrollView style={styles.panel} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>{body}</ScrollView>
        : <View style={[styles.panel, styles.content]}>{body}</View>}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </>
  );

  return (
    <Screen scroll={compact} footer={footer} contentStyle={compact && sideBySide ? scanWideColumn : iPadQrColumn} title="Pindai QR pelanggan" back={busy ? undefined : () => {
      if (scanning) closeScanner();
      else if (router.canGoBack()) router.back();
      else router.replace(cashier ? "/kasir" : "/home");
    }}>
      {body}
    </Screen>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1 },
  content: { gap: 14 },
  footer: { gap: 8 },
  middle: { flex: 1, justifyContent: "center" },
  hint: { minHeight: 52, alignItems: "center", justifyContent: "center" },
  keypad: { marginHorizontal: -16 },
});
