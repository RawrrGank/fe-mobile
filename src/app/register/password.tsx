import { router } from "expo-router";
import { useState } from "react";

import { PasswordRules } from "@/components/password-rules";
import { Button, Screen, ScreenTitle, TextField } from "@/components/ui";
import { passwordRules } from "@/lib/validation";
import { useOnboarding } from "@/store/onboarding-store";

/** Step 4 — prototype `onb-pass`. Continues to step 5 (jenis pengajuan). */
export default function PasswordStep() {
  const email = useOnboarding((s) => s.email);
  const set = useOnboarding((s) => s.set);
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");

  const valid = passwordRules(pass).every((r) => r.ok) && pass === pass2;

  const submit = () => {
    // TODO(integrasi): buat akun dengan password ini.
    set({ passwordSet: true });
    router.push("/onboarding/submission-type");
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
