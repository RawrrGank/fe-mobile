import { Redirect, router } from "expo-router";
import { useRef, useState } from "react";
import { Alert, type TextInputInstance } from "react-native";

import { useLogout } from "@/hooks/use-logout";
import { AppText, Button, PasswordRules, Screen, ScreenTitle, TextField } from "@/components/ui";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { passwordRules } from "@/lib/validation";
import { auth } from "@/services/auth";
import { showBanner } from "@/store/in-app-banner-store";
import { isCashier, useAuthStore, withSession } from "@/store/session-store";
import { colors, fonts } from "@/theme";

type Field = "oldPassword" | "newPassword" | "confirm";

/**
 * Ubah password sendiri (AUTH-10/11), Part 7A: Simpan below the fields (T-12), keyboard "Berikutnya"/"Selesai",
 * first error focused, success as a banner on the next screen. Kasir with an initial password must pass here first (AUTH-05, CSH-02).
 */
export default function ChangePassword() {
  const user = useAuthStore((s) => s.user);
  const update = useAuthStore((s) => s.update);
  const [oldPassword, setOld] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const oldRef = useRef<TextInputInstance>(null);
  const nextRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);
  const logout = useLogout();

  if (!user) return <Redirect href="/login" />;
  const forced = isCashier(user) && !!user.mustChangePassword;
  const home = isCashier(user) ? "/kasir" : "/account";
  const refs: Record<Field, typeof oldRef> = { oldPassword: oldRef, newPassword: nextRef, confirm: confirmRef };
  const focusFirst = (e: Partial<Record<Field, string>>) => {
    const first = (["oldPassword", "newPassword", "confirm"] as const).find((key) => e[key]);
    if (first) refs[first].current?.focus();
  };
  const matches = confirm.length > 0 && confirm === next;

  const submit = async () => {
    if (locked.current) return;
    const e: Partial<Record<Field, string>> = {};
    if (!oldPassword) e.oldPassword = forced ? "Isi password awal dari pemilik usaha" : "Isi password lama";
    if (!passwordRules(next).every((rule) => rule.ok)) e.newPassword = "Password baru belum memenuhi semua syarat";
    else if (next === oldPassword) e.newPassword = "Password baru harus berbeda";
    if (confirm !== next) e.confirm = "Konfirmasi password tidak sama";
    setErrors(e);
    if (Object.keys(e).length) {
      focusFirst(e);
      return;
    }
    locked.current = true;
    setBusy(true);
    try {
      await withSession((token) => auth.changePassword(token, oldPassword, next));
      update({ mustChangePassword: false });
      router.replace(home);
      showBanner({ title: "Password diubah", message: "Pakai password baru saat masuk berikutnya.", tone: "success" });
    } catch (error) {
      const details = fieldErrors(error);
      if (Object.keys(details).length) {
        const server = { oldPassword: details.oldPassword, newPassword: details.newPassword };
        setErrors(server);
        focusFirst(server);
      } else Alert.alert("Gagal mengubah password", errorMessage(error));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen
      title={forced ? undefined : "Ubah Password"}
      back={forced ? undefined : () => (router.canGoBack() ? router.back() : router.replace(home))}
    >
      <ScreenTitle
        title={forced ? "Buat password baru" : "Ganti password akun"}
        subtitle={forced ? "Password awal dari pemilik usaha wajib diganti sebelum mulai bertransaksi." : "Masukkan password lama lalu buat password baru."}
      />
      <TextField
        inputRef={oldRef}
        label={forced ? "Password awal" : "Password lama"}
        value={oldPassword}
        onChangeText={(value) => { setOld(value); if (errors.oldPassword) setErrors((e) => ({ ...e, oldPassword: undefined })); }}
        error={errors.oldPassword}
        password
        autoComplete="current-password"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => nextRef.current?.focus()}
        testID="input-old-password"
      />
      <TextField
        inputRef={nextRef}
        label="Password baru"
        value={next}
        onChangeText={(value) => { setNext(value); if (errors.newPassword) setErrors((e) => ({ ...e, newPassword: undefined })); }}
        error={errors.newPassword}
        password
        autoComplete="new-password"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => confirmRef.current?.focus()}
        testID="input-new-password"
      />
      <PasswordRules value={next} />
      <TextField
        inputRef={confirmRef}
        label="Ulangi password baru"
        value={confirm}
        onChangeText={(value) => { setConfirm(value); if (errors.confirm) setErrors((e) => ({ ...e, confirm: undefined })); }}
        error={errors.confirm}
        password
        autoComplete="new-password"
        returnKeyType="done"
        onSubmitEditing={() => void submit()}
        testID="input-confirm-password"
      />
      {matches && !errors.confirm ? (
        <AppText variant="small" color={colors.success} style={{ fontFamily: fonts.bold, marginTop: -8 }}>Cocok ✓</AppText>
      ) : null}
      <Button title="Simpan password" loading={busy} onPress={() => void submit()} testID="btn-save-password" />
      {forced ? <Button title="Keluar" variant="link" style={{ alignSelf: "center" }} onPress={() => void logout()} /> : null}
    </Screen>
  );
}
