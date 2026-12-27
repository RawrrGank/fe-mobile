import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import { Alert, View } from "react-native";

import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { OutletSelect } from "@/components/outlets";
import { useApiQuery } from "@/hooks/use-api-query";
import { useCashierWrites } from "@/hooks/use-mutations";
import { useOutlets } from "@/hooks/use-outlets";
import { useOutletStore } from "@/store/outlet-store";
import { PasswordReveal } from "@/components/pos";
import { AppText, Badge, BottomSheet, Button, Card, ErrorView, InfoRow, LoadingView, PagedFooter, Screen, TextField, confirmDialog } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { DEFAULT_CASHIER_DISCOUNT_PERCENT } from "@/lib/discount";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { dateTime, onlyDigits } from "@/lib/format";
import { cashiers, discountLimitsEnabled, type Cashier, type LoginRecord } from "@/services/cashiers";
import { colors } from "@/theme";

/** Detail kasir: ubah nama, reset password, aktif/nonaktif, riwayat login (CSH-01–03). */
export default function CashierDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { value: active, error: outletError, retry } = useOutlets("ACTIVE");
  const [moving, setMoving] = useState(false);
  const [triedMove, setTriedMove] = useState(false);
  const [target, setTarget] = useState<string | null>(null);
  const client = useQueryClient();
  const writes = useCashierWrites();
  const detailKey = ["cashiers", "detail", id] as const;
  const { value: cashier, error, retry: retryDetail, refresh } = useApiQuery(detailKey, () => cashiers.detail(id!), { enabled: !!id });
  // Hasil aksi tulis langsung ditaruh di cache agar layar tidak menunggu muat ulang.
  const setCashier = (updated: Cashier) => { client.setQueryData(detailKey, updated); };
  const [busy, setBusy] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [limitOpen, setLimitOpen] = useState(false);
  const [limit, setLimit] = useState("");
  const [limitError, setLimitError] = useState("");
  const [password, setPassword] = useState<string>();
  const locked = useRef(false);

  const loadHistory = useCallback((page: number) => cashiers.loginHistory(id ?? "", page), [id]);
  const history = usePagedList(["cashier-logins", id], loadHistory, (item: LoginRecord) => `${item.at}-${item.device}-${item.ip}`);
  const pull = usePullRefresh(refresh, history.refresh);

  const run = async (action: () => Promise<void>, title: string) => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      await action();
    } catch (failure) {
      Alert.alert(title, errorMessage(failure));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  const back = () => (router.canGoBack() ? router.back() : router.replace("/pos/cashiers"));
  if (error) return <Screen title="Kasir" back={back}><ErrorView message={error} onRetry={retryDetail} /></Screen>;
  if (!cashier || !id) return <Screen title="Kasir" back={back}><LoadingView /></Screen>;

  const rename = async () => {
    if (!name.trim()) return setNameError("Isi nama kasir");
    await run(async () => {
      try {
        setCashier(await writes.rename(id, name.trim()));
        setRenaming(false);
      } catch (failure) {
        const message = fieldErrors(failure).name;
        if (!message) throw failure;
        setNameError(message);
      }
    }, "Gagal mengubah nama");
  };

  const discountLimit = cashier.maxDiscountPercent ?? DEFAULT_CASHIER_DISCOUNT_PERCENT;
  const saveLimit = async () => {
    if (!limit || Number(limit) > 100) return setLimitError("Isi 0 sampai 100");
    await run(async () => {
      try {
        setCashier(await writes.setDiscountLimit(id, Number(limit)));
        setLimitOpen(false);
      } catch (failure) {
        const message = fieldErrors(failure).maxDiscountPercent;
        if (!message) throw failure;
        setLimitError(message);
      }
    }, "Gagal mengubah batas diskon");
  };

  const reset = () =>
    confirmDialog("Reset password kasir?", "Password lama tidak berlaku lagi. Kasir wajib mengganti password baru saat login berikutnya.", [
      { text: "Batal", style: "cancel" },
      {
        text: "Reset",
        onPress: () => void run(async () => {
          const result = await writes.resetPassword(id);
          setPassword(result.initialPassword ?? "");
        }, "Gagal reset password"),
      },
    ]);

  const toggle = () =>
    Alert.alert(
      cashier.active ? "Nonaktifkan kasir?" : "Aktifkan kembali kasir?",
      cashier.active
        ? "Kasir tidak bisa login dan sesi yang berjalan dicabut. Riwayat transaksinya tetap tersimpan."
        : "Kasir bisa login lagi dengan username yang sama.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: cashier.active ? "Nonaktifkan" : "Aktifkan",
          style: cashier.active ? "destructive" : "default",
          onPress: () => void run(async () => setCashier(await writes.setStatus(id, !cashier.active)), "Gagal mengubah status"),
        },
      ],
    );

  return (
    <Screen {...pull} title="Detail Kasir" back={back}>
      <View style={{ gap: 6 }}>
        <Badge label={cashier.active ? "Aktif" : "Nonaktif"} tone={cashier.active ? "ok" : "mut"} />
        <AppText variant="h1">{cashier.name}</AppText>
      </View>
      <Card>
        <InfoRow label="Outlet" value={cashier.outlet ? `${cashier.outlet.name} (${cashier.outlet.code})` : "—"} />
        <InfoRow label="Username" value={cashier.username} />
        <InfoRow label="Batas diskon" value={`${discountLimit}%${cashier.maxDiscountPercent == null ? " (bawaan)" : ""}`} />
        <InfoRow label="Login terakhir" value={cashier.lastLoginAt ? dateTime(cashier.lastLoginAt) : "Belum pernah"} />
        <InfoRow label="Dibuat" value={cashier.createdAt ? dateTime(cashier.createdAt) : "—"} last />
      </Card>

      <View style={{ gap: 8 }}>
        <Button title="Ubah nama" variant="outline" icon="edit" disabled={busy}
          onPress={() => { setName(cashier.name); setNameError(""); setRenaming(true); }} />
        {discountLimitsEnabled ? (
          <Button title="Ubah batas diskon" variant="outline" disabled={busy}
            onPress={() => { setLimit(String(discountLimit)); setLimitError(""); setLimitOpen(true); }} testID="btn-cashier-discount-limit" />
        ) : null}
        <Button title="Pindah outlet" variant="outline" disabled={busy} onPress={() => { setTarget(null); setMoving(true); }} />
        <Button title="Reset password" variant="outline" icon="lock" disabled={busy} onPress={reset} testID="btn-cashier-reset" />
        <Button title={cashier.active ? "Nonaktifkan kasir" : "Aktifkan kembali"} variant={cashier.active ? "danger" : "primary"}
          loading={busy} onPress={toggle} testID="btn-cashier-toggle" />
      </View>

      <View>
        <AppText variant="h2">Riwayat login</AppText>
        {history.items.map((item, index) => (
          <View key={`${item.at}-${index}`} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider, gap: 2 }}>
            <AppText variant="bodyStrong">{item.at ? dateTime(item.at) : "—"}</AppText>
            <AppText variant="caption" color={colors.muted}>{[item.device, item.ip].filter(Boolean).join(" · ") || "Perangkat tidak diketahui"}</AppText>
          </View>
        ))}
        {!history.loading && !history.error && !history.items.length ? (
          <AppText variant="caption" color={colors.muted} style={{ paddingVertical: 10 }}>Belum ada riwayat login.</AppText>
        ) : null}
        <PagedFooter loading={history.loading} error={history.error} hasNext={history.hasNext} onRetry={history.retry} onMore={history.loadMore} />
      </View>

      <BottomSheet visible={renaming} onClose={() => setRenaming(false)} title="Ubah nama kasir">
        <TextField label="Nama kasir" value={name} onChangeText={(v) => { setName(v); setNameError(""); }} error={nameError || undefined} maxLength={50} autoFocus />
        <AppText variant="caption" color={colors.muted}>Username tidak berubah.</AppText>
        <Button title="Simpan" loading={busy} onPress={() => void rename()} />
      </BottomSheet>

      <BottomSheet visible={limitOpen} onClose={() => setLimitOpen(false)} title="Batas diskon kasir">
        <TextField label="Batas diskon (%)" value={limit} onChangeText={(v) => { setLimit(onlyDigits(v).slice(0, 3)); setLimitError(""); }}
          error={limitError || undefined} keyboardType="number-pad" autoFocus />
        <AppText variant="caption" color={colors.muted}>Dihitung dari subtotal pesanan, untuk diskon rupiah dan persen. Isi 0 agar kasir tidak bisa memberi diskon. Aplikasi kasir memakai batas baru setelah dibuka ulang.</AppText>
        <Button title="Simpan" loading={busy} onPress={() => void saveLimit()} testID="btn-cashier-discount-save" />
      </BottomSheet>

      <BottomSheet visible={moving} onClose={() => { if (!busy) { setMoving(false); setTriedMove(false); } }} title="Pindah outlet">
        <OutletSelect inline items={active?.filter((outlet) => outlet.id !== cashier.outlet?.id)} value={target}
          onChange={setTarget} error={outletError} retry={retry} disabled={busy} />
        <AppText variant="caption">Kasir harus masuk kembali dengan kode outlet baru.</AppText>
        {triedMove && !target ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">Pilih outlet tujuan dulu.</AppText> : null}
        <Button title="Pindahkan kasir" disabled={busy} onPress={() => {
          setTriedMove(true);
          if (!target) return;
          void run(async () => {
            setCashier(await writes.move(id, target));
            useOutletStore.getState().invalidate();
            setMoving(false);
          }, "Gagal memindahkan kasir");
        }} />
      </BottomSheet>

      <PasswordReveal visible={password !== undefined} onClose={() => setPassword(undefined)} title="Password baru kasir"
        outlet={cashier.outlet} username={cashier.username} password={password} />
    </Screen>
  );
}
