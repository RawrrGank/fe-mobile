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

  const valid = passwordRules(pass).every((r) => r.ok) && pass === pass2 && (useMock || !!name.trim());

  const submit = async () => {
    if (submitting.current || !valid) return;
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
      if (useMock) router.push("/onboarding/submission-type");
      else router.replace("/register/otp");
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
    <Screen back step={useMock ? 4 : 3} footer={<Button title="Lanjut" loading={busy} disabled={!valid} onPress={submit} testID="btn-next" />}>
      <ScreenTitle title="Buat password login baru" subtitle={`Password akan dipakai untuk masuk ke akun wondr merchant ${email}.`} />
      {!useMock ? (
        <TextField
          label="Nama lengkap sesuai rekening"
          value={name}
          onChangeText={setName}
          hint={holderNameMasked ? `Nama pemegang rekening: ${holderNameMasked}` : undefined}
          maxLength={100}
          autoComplete="name"
          disabled={busy}
        />
      ) : null}
      <TextField label="Password" value={pass} onChangeText={setPass} password autoComplete="new-password" disabled={busy} />
      <PasswordRules value={pass} />
      <TextField
        label="Konfirmasi Password"
        value={pass2}
        onChangeText={setPass2}
        password
        autoComplete="new-password"
        disabled={busy}
        error={pass2 && pass2 !== pass ? "Password belum sama" : undefined}
      />
    </Screen>
  );
}
