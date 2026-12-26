import { router } from "expo-router";
import { useRef, useState } from "react";
import { Alert } from "react-native";

import { Button, PasswordRules, Screen, ScreenTitle, TextField } from "@/components/ui";
import { errorMessage } from "@/lib/errors";
import { passwordRules } from "@/lib/validation";
import { DUMMY_ACCOUNT } from "@/mocks/fixtures";
import { auth } from "@/services/auth";
import { ApiError, useMock } from "@/services/http";
import { useOnboarding } from "@/store/onboarding-store";

export default function PasswordStep() {
  const email = useOnboarding((state) => state.email);
  const holderNameMasked = useOnboarding((state) => state.holderNameMasked);
  const submitting = useRef(false);
  const set = useOnboarding((s) => s.set);
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const rulesOk = passwordRules(pass).every((r) => r.ok);
  const valid = rulesOk && pass === pass2 && (useMock || !!name.trim());
  // Errors appear after the first "Lanjut" and clear themselves as each field is fixed.
  const [tried, setTried] = useState(false);

  const submit = async () => {
    if (submitting.current) return;
    setTried(true);
    if (!valid) return;
    submitting.current = true;
    setBusy(true);
    try {
      const { phone, ktp } = useOnboarding.getState();
      await auth.register({
        email,
        phone: `0${phone}`,
        name: useMock ? ktp?.name ?? DUMMY_ACCOUNT.holderName : name.trim(),
        password: pass,
      });
      set({ passwordSet: true });
      router.replace("/register/otp");
    } catch (error) {
      const message = error instanceof ApiError && error.details?.length
        ? error.details.map((detail) => detail.message).join("\n")
        : errorMessage(error);
      Alert.alert("Gagal membuat akun", message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen back step={3} footer={<Button title="Lanjut" loading={busy} onPress={submit} testID="btn-next" />}>
      <ScreenTitle title="Buat password login baru" subtitle={`Password akan dipakai untuk masuk ke akun wondr merchant ${email}.`} />
      {!useMock ? (
        <TextField
          label="Nama lengkap sesuai rekening"
          value={name}
          onChangeText={setName}
          hint={holderNameMasked ? `Nama pemegang rekening: ${holderNameMasked}` : undefined}
          error={tried && !name.trim() ? "Isi nama sesuai rekening." : undefined}
          maxLength={100}
          autoComplete="name"
          disabled={busy}
        />
      ) : null}
      <TextField label="Password" value={pass} onChangeText={setPass} password autoComplete="new-password" disabled={busy}
        error={tried && !rulesOk ? (pass ? "Password belum memenuhi semua syarat." : "Isi password dulu.") : undefined} />
      <PasswordRules value={pass} />
      <TextField
        label="Konfirmasi Password"
        value={pass2}
        onChangeText={setPass2}
        password
        autoComplete="new-password"
        disabled={busy}
        error={pass2 ? (pass2 !== pass ? "Password belum sama" : undefined) : tried ? "Ulangi password di sini." : undefined}
      />
    </Screen>
  );
}
