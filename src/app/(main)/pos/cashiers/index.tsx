import { router, useIsFocused } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { OutletFilter, OutletSelect } from "@/components/outlets";
import { useCashierWrites } from "@/hooks/use-mutations";
import { useOutlets } from "@/hooks/use-outlets";
import { useApiQuery } from "@/hooks/use-api-query";
import { useOutletStore } from "@/store/outlet-store";
import { PasswordReveal } from "@/components/pos";
import { AppText, BottomSheet, Button, EmptyState, ErrorView, Icon, LoadingView, Screen, TextField } from "@/components/ui";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { dateTime } from "@/lib/format";
import { cashiers, type Cashier } from "@/services/cashiers";
import { colors, fonts } from "@/theme";

/** Akun kasir (CSH-01, AUTH-05). */
export default function Cashiers() {
  const focused = useIsFocused();
  const [creating, setCreating] = useState(false);
  const outletFilter = useOutletStore((state) => state.selectedOutletId);
  const { value: active, error: outletError, retry } = useOutlets("ACTIVE");
  const [assignment, setAssignment] = useState<string | null>(null);
  const outletId = active?.find((outlet) => outlet.id === assignment)?.id ?? (active?.length === 1 ? active[0].id : null);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ cashier: Cashier; password: string }>();
  const locked = useRef(false);
  const [tried, setTried] = useState(false);

  const { value: items, error, retry: retryList, refresh } = useApiQuery(["cashiers", "list", outletFilter], () => cashiers.list(outletFilter), { enabled: focused });
  const pull = usePullRefresh(refresh);

  const { create: createCashier } = useCashierWrites();

  const create = async () => {
    if (locked.current) return;
    setTried(true);
    if (!name.trim()) setNameError("Isi nama kasir");
    if (!outletId || !name.trim()) return;
    locked.current = true;
    setBusy(true);
    try {
      const result = await createCashier(name.trim(), outletId);
      setCreating(false);
      setName("");
      setCreated({ cashier: result.cashier, password: result.initialPassword });
    } catch (failure) {
      setNameError(fieldErrors(failure).name ?? errorMessage(failure));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen {...pull}
      title="Akun Kasir"
      back={() => (router.canGoBack() ? router.back() : router.replace("/pos"))}
      headerRight={
        <Pressable onPress={() => { setCreating(true); setNameError(""); setTried(false); }} style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center" }}
          accessibilityRole="button" accessibilityLabel="Tambah kasir" testID="btn-cashier-new">
          <Icon name="plus" size={22} />
        </Pressable>
      }
    >
      <OutletFilter />
      {error ? <ErrorView message={error} onRetry={retryList} /> : !items ? <LoadingView /> : items.length ? (
        <>
          {items.map((item) => (
            // Part 4: flat row — name, username · outlet, last login; status as neutral text.
            <Pressable key={item.id} accessibilityRole="button" onPress={() => router.push({ pathname: "/pos/cashiers/[id]", params: { id: item.id } })}
              style={({ pressed }) => [styles.row, !item.active && { opacity: 0.6 }, pressed && { backgroundColor: colors.surface }]}>
              <View style={{ flex: 1, gap: 1 }}>
                <AppText style={{ fontFamily: fonts.bold, fontSize: 15 }} numberOfLines={1}>{item.name}</AppText>
                <AppText variant="caption" color={colors.muted} numberOfLines={1}>{`${item.username} · ${item.outlet?.name ?? "—"}`}</AppText>
                <AppText variant="caption" color={item.lastLoginAt ? colors.muted : colors.warning}
                  style={item.lastLoginAt ? undefined : { fontFamily: fonts.semibold }}>
                  {item.lastLoginAt ? `Login terakhir ${dateTime(item.lastLoginAt)}` : "Belum pernah login"}
                </AppText>
              </View>
              <AppText variant="small" style={{ fontFamily: fonts.semibold }} color={item.active ? colors.success : colors.muted}>
                {item.active ? "Aktif" : "Nonaktif"}
              </AppText>
            </Pressable>
          ))}
          <AppText variant="caption" color={colors.muted}>Username dibuat otomatis dengan format kodemerchant.nama dan tidak bisa diubah.</AppText>
        </>
      ) : (
        <EmptyState icon="users" title="Belum ada akun kasir" subtitle="Kasir login dengan kode outlet dan username sendiri dan hanya bisa membuka mode Kasir."
          action={<Button title="Buat akun kasir" size="sm" onPress={() => { setTried(false); setCreating(true); }} />} />
      )}

      <BottomSheet visible={creating} onClose={() => setCreating(false)} title="Akun kasir baru">
        <TextField label="Nama kasir" value={name} onChangeText={(v) => { setName(v); setNameError(""); }} error={nameError || undefined}
          maxLength={50} autoFocus placeholder="Contoh: Andi Pratama" />
        <OutletSelect inline items={active} value={outletId} onChange={setAssignment} error={outletError} retry={retry} disabled={busy} />
        <AppText variant="caption" color={colors.muted}>Sistem membuat username dan password awal. Kasir wajib menggantinya saat login pertama.</AppText>
        {tried && !outletId ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">Pilih outlet untuk kasir ini.</AppText> : null}
        <Button title="Buat Akun" loading={busy} onPress={() => void create()} testID="btn-cashier-create" />
      </BottomSheet>

      <PasswordReveal visible={!!created} onClose={() => setCreated(undefined)} title="Akun kasir dibuat"
        outlet={created?.cashier.outlet} username={created?.cashier.username} password={created?.password} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.divider },
});
