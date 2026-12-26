import { randomUUID } from "expo-crypto";
import { Redirect, router, useIsFocused } from "expo-router";
import { useRef, useState, type ReactNode } from "react";

import { usePaymentWrites } from "@/hooks/use-mutations";
import { OutletSelect } from "@/components/outlets";
import { CpmScan } from "@/components/payments/cpm-scan";
import { CpmConfirm, CpmSummary } from "@/components/payments/cpm-confirm";
import { AppText, Button, Notice, Screen, TextField } from "@/components/ui";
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

export function CpmReceive({ initialOutletId, resume, initialAmount, tabs, onOutletChange }: {
  initialOutletId?: string;
  resume?: string;
  initialAmount?: string;
  /** Diisi saat tampil sebagai tab di layar QRIS. */
  tabs?: ReactNode;
  onOutletChange?: (id: string) => void;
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
  const [outletId, setOutletId] = useState<string | null>(initialOutletId ?? selectedOutlet);
  const [amount, setAmount] = useState(() => onlyDigits(initialAmount ?? "").slice(0, 10));
  const [scanning, setScanning] = useState(false);
  const [qrContent, setQrContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [tried, setTried] = useState(false);
  const locked = useRef(false);
  const writes = usePaymentWrites();

  if (!user) return <Redirect href="/login" />;
  if (user.merchantAccess === false) return <Redirect href="/onboarding/status" />;
  if (cashier && user.mustChangePassword) return <Redirect href="/change-password" />;

  if (previous && previous.id !== resume) return <Redirect href={{ pathname: "/qris-cpm/[id]", params: { id: previous.id } }} />;
  const selected = previous?.outletId ?? outletId;
  const outlet = cashier ? user.outlet : outlets?.find((item) => item.id === selected) ?? (!previous && outlets?.length === 1 ? outlets[0] : undefined);
  const value = previous?.amount ?? Number(amount);
  const max = limits?.cpmMax;
  const valid = previous !== undefined && !!limits && max != null && !!outlet
    && (!previous || previous.outletId === outlet.id) && Number.isSafeInteger(value) && value >= limits.min && value <= max && !suspended;
  // Only what the user can fix; loading and server problems have their own notices.
  const problem = !tried || previous || !limits || max == null ? undefined
    : !outlet ? "Pilih outlet dulu."
    : !value ? "Isi nominal dulu."
    : value < limits.min ? `Nominal minimal ${rupiah(limits.min)}.`
    : value > max ? `Nominal maksimal ${rupiah(max)}.` : undefined;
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

  return (
    <Screen title={tabs !== undefined ? "QRIS" : "Pindai QR pelanggan"} back={busy ? undefined : () => {
      if (scanning) closeScanner();
      else if (router.canGoBack()) router.back();
      else router.replace(cashier ? "/kasir" : "/home");
    }}>
      {compact ? null : tabs}
      {compact ? (
        <CpmSummary outletName={outlet?.name} amount={value} onEdit={closeScanner} disabled={busy} />
      ) : (
        <>
          {cashier ? <AppText>{outlet?.name ?? "Outlet kasir belum tersedia"}</AppText> : (
            <OutletSelect items={outlets} value={outlet?.id ?? null} onChange={(id) => { setOutletId(id); if (id) onOutletChange?.(id); }}
              error={outletError} retry={retry} disabled={busy || !!previous} />
          )}
          <TextField label="Nominal (Rp)" value={previous ? String(previous.amount) : amount}
            onChangeText={(text) => setAmount(onlyDigits(text).slice(0, 10))}
            hint={max ? `Maksimal ${rupiah(max)}` : undefined}
            keyboardType="number-pad" disabled={busy || !!previous} />
        </>
      )}
      {attemptError || limitsError ? <Button title="Coba muat ulang" variant="outline" onPress={() => { reloadAttempt(); retryLimits(); }} /> : null}
      {limits && max == null ? <Notice tone="warn">Pindai QR pelanggan belum tersedia di server ini.</Notice> : null}
      {previous && !valid && limits ? <Notice tone="warn">Pembayaran ini harus dipulihkan dari outlet asal dengan batas nominal yang berlaku.</Notice> : null}
      {suspended ? <Notice tone="warn">Merchant sedang dinonaktifkan sementara.</Notice> : null}
      {failure ? <Notice tone="warn">{failure}</Notice> : null}
      {scanning && focused ? (
        <CpmScan detected={!!qrContent} onScan={setQrContent} />
      ) : null}
      {qrContent ? (
        <CpmConfirm outletName={outlet?.name} amount={value} busy={busy} disabled={!valid}
          onConfirm={() => void confirm()} onRescan={() => { setQrContent(""); setScanning(true); }} />
      ) : !scanning ? (
        <>
          {problem ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">{problem}</AppText> : null}
          <Button title="Buka kamera" icon="qr" disabled={!limits || max == null || suspended} onPress={start(() => { setFailure(""); setScanning(true); })} />
          {useMock ? <Button title="Pakai QR demo" variant="outline" disabled={!limits || max == null || suspended} onPress={start(() => setQrContent("DEMO-CPM-SUCCESS"))} /> : null}
        </>
      ) : null}
    </Screen>
  );
}
