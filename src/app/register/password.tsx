import { router } from "expo-router";
import { useRef, useState } from "react";
import { Alert } from "react-native";

import { PasswordRules } from "@/components/password-rules";
import { Button, Screen, ScreenTitle, TextField } from "@/components/ui";
import { passwordRules } from "@/lib/validation";
import { DUMMY_ACCOUNT } from "@/mocks/fixtures";
import { auth } from "@/services/auth";
import { ApiError } from "@/services/http";
import { useOnboarding } from "@/store/onboarding-store";

/** Step 4 — prototype `onb-pass`. Continues to step 5 (jenis pengajuan). */
export default function PasswordStep() {
  const email = useOnboarding((state) => state.email);
  const submitting = useRef(false);
  const set = useOnboarding((s) => s.set);
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");

  const valid = passwordRules(pass).every((r) => r.ok) && pass === pass2;

  const submit = async () => {
    if (submitting.current || !valid) return;
    submitting.current = true;
    try {
      // TODO(BE): register real perlu terjadi sebelum OTP. Layout menjaga layar ini khusus mock.
      const { phone, ktp } = useOnboarding.getState();
      await auth.register({ email, phone: `0${phone}`, name: ktp?.name ?? DUMMY_ACCOUNT.holderName, password: pass });
      set({ passwordSet: true });
      router.push("/onboarding/submission-type");
    } catch (error) {
      const message = error instanceof ApiError && error.details?.length
        ? error.details.map((detail) => detail.message).join("\n")
        : (error as Error).message;
      Alert.alert("Gagal membuat akun", message);
    } finally {
      submitting.current = false;
    }
  };

  return (
    <Screen back step={4} footer={<Button title="Lanjut" disabled={!valid} onPress={submit} testID="btn-next" />}>
      <ScreenTitle title="Buat password login baru" subtitle={`Password akan dipakai untuk masuk ke akun wondr merchant ${email}.`} />
      <TextField label="Password" value={pass} onChangeText={setPass} password maxLength={12} autoComplete="new-password" />
      <PasswordRules value={pass} />
      <TextField
        label="Konfirmasi Password"
        value={pass2}
        onChangeText={setPass2}
        password
        maxLength={12}
        autoComplete="new-password"
        error={pass2 && pass2 !== pass ? "Password belum sama" : undefined}
      />
    </Screen>
  );
}
