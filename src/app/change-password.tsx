import { Redirect, router } from "expo-router";
import { useRef, useState } from "react";
import { Alert } from "react-native";

import { PasswordRules } from "@/components/password-rules";
import { useLogout } from "@/hooks/use-logout";
import { Button, Notice, Screen, ScreenTitle, TextField } from "@/components/ui";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { passwordRules } from "@/lib/validation";
import { auth } from "@/services/auth";
import { isCashier, useSession, withSession } from "@/store/session-store";

/** Ubah password sendiri (AUTH-10/11). Kasir dengan password awal wajib lewat sini dulu (AUTH-05, CSH-02). */
export default function ChangePassword() {
  const user = useSession((s) => s.user);
  const update = useSession((s) => s.update);
  const [oldPassword, setOld] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const logout = useLogout();

  if (!user) return <Redirect href="/login" />;
  const forced = isCashier(user) && !!user.mustChangePassword;
  const home = isCashier(user) ? "/kasir" : "/account";

  const submit = async () => {
    if (locked.current) return;
    const e: Record<string, string> = {};
    if (!oldPassword) e.oldPassword = forced ? "Isi password awal dari pemilik usaha" : "Isi password lama";
    if (!passwordRules(next).every((rule) => rule.ok)) e.newPassword = "Password baru belum memenuhi semua syarat";
    else if (next === oldPassword) e.newPassword = "Password baru harus berbeda";
    if (confirm !== next) e.confirm = "Konfirmasi password tidak sama";
    setErrors(e);
    if (Object.keys(e).length) return;
    locked.current = true;
    setBusy(true);
    try {
      await withSession((token) => auth.changePassword(token, oldPassword, next));
      update({ mustChangePassword: false });
      Alert.alert("Password diubah", "Gunakan password baru saat masuk berikutnya.");
      router.replace(home);
    } catch (error) {
      const details = fieldErrors(error);
      if (Object.keys(details).length) setErrors({ oldPassword: details.oldPassword ?? "", newPassword: details.newPassword ?? "" });
      else Alert.alert("Gagal mengubah password", errorMessage(error));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen
      title="Ubah Password"
      back={forced ? undefined : () => (router.canGoBack() ? router.back() : router.replace(home))}
      footer={<>
        <Button title="Simpan Password" loading={busy} onPress={submit} testID="btn-save-password" />
        {forced ? <Button title="Keluar" variant="link" style={{ alignSelf: "center" }} onPress={() => void logout()} /> : null}
      </>}
    >
      <ScreenTitle
        title={forced ? "Buat password baru" : "Ganti password akun"}
        subtitle={forced ? "Password awal dari pemilik usaha wajib diganti sebelum mulai bertransaksi." : "Masukkan password lama lalu buat password baru."}
      />
      {forced ? <Notice tone="warn" icon="lock">Kamu masuk dengan password awal.</Notice> : null}
      <TextField label={forced ? "Password awal" : "Password lama"} value={oldPassword} onChangeText={setOld}
        error={errors.oldPassword || undefined} password autoComplete="current-password" />
      <TextField label="Password baru" value={next} onChangeText={setNext} error={errors.newPassword || undefined}
        password autoComplete="new-password" maxLength={12} />
      <PasswordRules value={next} />
      <TextField label="Konfirmasi password baru" value={confirm} onChangeText={setConfirm} error={errors.confirm}
        password autoComplete="new-password" maxLength={12} />
    </Screen>
  );
}
