import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Pressable } from "react-native";

import { PasswordReveal } from "@/components/pos/password-reveal";
import { AppText, Badge, BottomSheet, Button, EmptyState, ErrorView, Icon, ListItem, LoadingView, Screen, TextField } from "@/components/ui";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { dateTime } from "@/lib/format";
import { cashiers, type Cashier } from "@/services/cashiers";
import { colors } from "@/theme";

/** Akun kasir (CSH-01, AUTH-05). */
export default function Cashiers() {
  const [items, setItems] = useState<Cashier[]>();
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ username: string; password: string }>();
  const locked = useRef(false);

  const load = useCallback(() => {
    setError("");
    cashiers.list().then(setItems).catch((failure: unknown) => setError(errorMessage(failure)));
  }, []);
  useFocusEffect(load);

  const create = async () => {
    if (locked.current) return;
    if (!name.trim()) return setNameError("Isi nama kasir");
    locked.current = true;
    setBusy(true);
    try {
      const result = await cashiers.create(name.trim());
      setCreating(false);
      setName("");
      setCreated({ username: result.cashier.username, password: result.initialPassword });
      setItems((list) => [...(list ?? []), result.cashier]);
    } catch (failure) {
      setNameError(fieldErrors(failure).name ?? errorMessage(failure));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen
      title="Akun Kasir"
      back={() => (router.canGoBack() ? router.back() : router.replace("/pos"))}
      headerRight={
        <Pressable onPress={() => { setCreating(true); setNameError(""); }} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
          accessibilityRole="button" accessibilityLabel="Tambah kasir" testID="btn-cashier-new">
          <Icon name="plus" size={22} />
        </Pressable>
      }
    >
      {error ? <ErrorView message={error} onRetry={load} /> : !items ? <LoadingView /> : items.length ? (
        <>
          {items.map((item) => (
            <ListItem
              key={item.id}
              icon="user"
              title={item.name}
              subtitle={`${item.username} · ${item.lastLoginAt ? `Login ${dateTime(item.lastLoginAt)}` : "Belum pernah login"}`}
              right={<Badge label={item.active ? "Aktif" : "Nonaktif"} tone={item.active ? "ok" : "mut"} />}
              onPress={() => router.push({ pathname: "/pos/cashiers/[id]", params: { id: item.id } })}
            />
          ))}
          <AppText variant="caption" color={colors.muted}>Username dibuat otomatis dengan format kodemerchant.nama dan tidak bisa diubah.</AppText>
        </>
      ) : (
        <EmptyState icon="users" title="Belum ada akun kasir" subtitle="Kasir login dengan username sendiri dan hanya bisa membuka mode Kasir."
          action={<Button title="Buat akun kasir" size="sm" onPress={() => setCreating(true)} />} />
      )}

      <BottomSheet visible={creating} onClose={() => setCreating(false)} title="Akun kasir baru">
        <TextField label="Nama kasir" value={name} onChangeText={(v) => { setName(v); setNameError(""); }} error={nameError || undefined}
          maxLength={50} autoFocus placeholder="Contoh: Andi Pratama" />
        <AppText variant="caption" color={colors.muted}>Sistem membuat username dan password awal. Kasir wajib menggantinya saat login pertama.</AppText>
        <Button title="Buat Akun" loading={busy} onPress={() => void create()} testID="btn-cashier-create" />
      </BottomSheet>

      <PasswordReveal visible={!!created} onClose={() => setCreated(undefined)} title="Akun kasir dibuat"
        username={created?.username} password={created?.password} />
    </Screen>
  );
}
