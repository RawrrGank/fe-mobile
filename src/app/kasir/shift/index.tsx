import { Redirect, router } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { KasirOutletChip, useKasirOutlet } from "@/components/pos/kasir-outlet";
import { differenceColor, differenceLabel, shiftPeriod, ShiftSummary } from "@/components/pos/shift-summary";
import { AppText, Button, confirmDialog, EmptyState, ErrorView, FlatRow, LoadingView, Notice, PagedFooter, Screen, TextField } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { useShiftWrites } from "@/hooks/use-mutations";
import { usePagedList } from "@/hooks/use-paged-list";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { useRequestId } from "@/hooks/use-request-id";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { onlyDigits, rupiah } from "@/lib/format";
import { ApiError } from "@/services/http";
import { track } from "@/services/product-analytics";
import { SHIFT_NOTE_MAX, shifts, shiftsEnabled, type Shift } from "@/services/shifts";
import { colors, fonts, radius } from "@/theme";

const back = () => (router.canGoBack() ? router.back() : router.replace("/kasir"));

/** Shift kasir: buka dengan modal awal, tutup dengan mencocokkan uang di laci. */
export default function ShiftScreen() {
  return shiftsEnabled ? <ShiftHome /> : <Redirect href="/kasir" />;
}

function ShiftHome() {
  const state = useKasirOutlet();
  const { cashier, outlet } = state;
  return cashier || outlet ? (
    <ShiftContent key={outlet?.id} state={state} outletId={cashier ? undefined : outlet?.id} cashier={cashier} />
  ) : (
    <Screen title="Shift kasir" back={back}>
      <View style={{ flexDirection: "row" }}><KasirOutletChip state={state} /></View>
      <EmptyState icon="store" title="Pilih outlet untuk melihat shift" />
    </Screen>
  );
}

function ShiftContent({ state, outletId, cashier }: { state: ReturnType<typeof useKasirOutlet>; outletId?: string; cashier: boolean }) {
  const current = useApiQuery(["shifts", "current", outletId], () => shifts.current(outletId));
  const history = usePagedList(["shifts", "list", outletId], (page) => shifts.list({ page, outletId }), (item: Shift) => item.id);
  const pull = usePullRefresh(current.refresh, history.refresh);
  const shift = current.value;

  return (
    <Screen {...pull} title="Shift kasir" back={back}>
      <View style={{ flexDirection: "row" }}><KasirOutletChip state={state} /></View>
      {shift ? <CloseShift key={shift.id} shift={shift} reload={current.refresh} />
        : current.error ? <ErrorView message={current.error} onRetry={current.retry} />
        : shift === null ? <OpenShift outletId={outletId} />
        : <LoadingView />}

      <View style={{ marginTop: 8 }}>
        <AppText variant="h2">{cashier ? "Riwayat shiftmu" : "Riwayat shift"}</AppText>
        {history.items.map((item) => (
          <FlatRow key={item.id} title={cashier ? shiftPeriod(item) : item.cashierName} subtitle={cashier ? `Tunai ${rupiah(item.cash.amount)}` : shiftPeriod(item)}
            right={<AppText style={styles.difference} color={differenceColor(item.difference ?? 0)}>{differenceLabel(item.difference ?? 0)}</AppText>}
            chevron onPress={() => router.push({ pathname: "/kasir/shift/[id]", params: { id: item.id } })} testID={`shift-${item.id}`} />
        ))}
        {!history.items.length && !history.loading && !history.error ? <AppText variant="small" color={colors.muted}>Belum ada shift yang ditutup.</AppText> : null}
        <PagedFooter loading={history.loading} error={history.error} hasNext={history.hasNext} onRetry={history.retry} onMore={history.loadMore} />
      </View>
    </Screen>
  );
}

function CashField({ label, value, onChange, error, hint, testID }: {
  label: string; value: string; onChange: (value: string) => void; error?: string; hint?: string; testID: string;
}) {
  return (
    <TextField label={label} value={value ? Number(value).toLocaleString("id-ID") : ""} placeholder="0" keyboardType="number-pad"
      onChangeText={(text) => onChange(onlyDigits(text).slice(0, 9).replace(/^0+(?=\d)/, ""))}
      prefix={<AppText weight="semibold">Rp</AppText>} error={error} hint={hint} testID={testID} />
  );
}

function OpenShift({ outletId }: { outletId?: string }) {
  const writes = useShiftWrites();
  const requestId = useRequestId();
  const [cash, setCash] = useState("");
  const [error, setError] = useState<{ field?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);

  const open = async () => {
    // Laci kosong diisi "0" dengan sengaja, supaya tidak tertukar dengan lupa mengisi.
    if (!cash) return setError({ field: "Isi modal awal. Tulis 0 bila laci kosong." });
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError({});
    try {
      const input = { openingCash: Number(cash), ...(outletId ? { outletId } : {}) };
      await writes.open({ requestId: requestId.idFor(input), ...input });
      requestId.reset();
    } catch (failure) {
      const field = fieldErrors(failure).openingCash;
      setError({ field, form: field ? undefined : errorMessage(failure) });
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <AppText style={styles.title}>Belum ada shift terbuka</AppText>
      <AppText variant="small" color={colors.muted}>Hitung uang di laci sebelum mulai berjualan. Penjualan sebelum shift dibuka tidak ikut dihitung.</AppText>
      <CashField label="Modal awal di laci" value={cash} onChange={(value) => { setCash(value); setError({}); }} error={error.field} testID="input-opening-cash" />
      {error.form ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">{error.form}</AppText> : null}
      <Button title="Buka shift" loading={busy} onPress={() => void open()} testID="btn-open-shift" />
    </View>
  );
}

function CloseShift({ shift, reload }: { shift: Shift; reload: () => Promise<unknown> }) {
  const writes = useShiftWrites();
  const requestId = useRequestId();
  const [cash, setCash] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<{ cash?: string; note?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const difference = cash ? Number(cash) - shift.expectedCash : undefined;

  const send = useCallback(async () => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      const input = { countedCash: Number(cash), expectedCash: shift.expectedCash, ...(note.trim() ? { note: note.trim() } : {}) };
      const closed = await writes.close(shift.id, { requestId: requestId.idFor(input), ...input });
      track("shift_closed", { balanced: closed.difference === 0 });
      router.push({ pathname: "/kasir/shift/[id]", params: { id: closed.id } });
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === "SHIFT_TOTALS_CHANGED") {
        await reload();
        setErrors({ form: "Ada transaksi baru di shift ini. Periksa lagi selisihnya, lalu tutup shift." });
        return;
      }
      const details = fieldErrors(failure);
      setErrors({ cash: details.countedCash, note: details.note, form: details.countedCash || details.note ? undefined : errorMessage(failure) });
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }, [cash, note, reload, requestId, shift.expectedCash, shift.id, writes]);

  const close = () => {
    const next = {
      cash: cash ? undefined : "Isi uang yang kamu hitung. Tulis 0 bila laci kosong.",
      note: difference && !note.trim() ? "Jelaskan selisihnya, misalnya salah memberi kembalian." : undefined,
    };
    setErrors(next);
    if (next.cash || next.note || difference === undefined) return;
    confirmDialog("Tutup shift?", `${difference === 0 ? "Uang di laci pas." : `Uang di laci ${differenceLabel(difference).toLowerCase()}.`} Shift yang sudah ditutup tidak bisa diubah.`, [
      { text: "Batal", style: "cancel" },
      { text: "Tutup shift", onPress: () => void send() },
    ]);
  };

  return (
    <View style={styles.card}>
      <View>
        <AppText style={styles.title}>Shift berjalan</AppText>
        <AppText variant="caption" color={colors.muted}>{`${shift.outlet.name} · ${shiftPeriod(shift)}`}</AppText>
      </View>
      <View><ShiftSummary shift={shift} /></View>
      {shift.pendingCount ? <Notice tone="warn">{`${shift.pendingCount} QR masih menunggu bayar. Uangnya tidak masuk laci, tetapi pastikan statusnya sebelum shift ditutup.`}</Notice> : null}
      <CashField label="Uang yang kamu hitung di laci" value={cash} onChange={(value) => { setCash(value); setErrors({}); }} error={errors.cash}
        hint="Termasuk modal awal." testID="input-counted-cash" />
      {difference !== undefined ? (
        <View style={styles.result} accessibilityLiveRegion="polite" testID="shift-difference">
          <AppText variant="small" color={colors.muted}>Selisih</AppText>
          <AppText style={styles.amount} color={differenceColor(difference)}>{differenceLabel(difference)}</AppText>
        </View>
      ) : null}
      {difference || note ? (
        <TextField label={difference ? "Penyebab selisih" : "Catatan (opsional)"} value={note} maxLength={SHIFT_NOTE_MAX} multiline
          onChangeText={(value) => { setNote(value); setErrors((before) => ({ ...before, note: undefined })); }} error={errors.note} testID="input-shift-note" />
      ) : null}
      {errors.form ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">{errors.form}</AppText> : null}
      <Button title="Tutup shift" loading={busy} onPress={close} testID="btn-close-shift" />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12, borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.lg, padding: 16 },
  title: { fontFamily: fonts.bold, fontSize: 16 },
  result: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  amount: { fontFamily: fonts.extrabold, fontSize: 18 },
  difference: { fontFamily: fonts.bold, fontSize: 13 },
});
