import { router } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";

import { AppText, Button, Logo, Screen, ScreenTitle, TextField } from "@/components/ui";
import { isEmail } from "@/lib/validation";
import { useOnboarding } from "@/store/onboarding-store";
import { useSession } from "@/store/session-store";

/** Prototype `onb-login`. Any valid email + password logs in (dummy) and opens Home. */
export default function Login() {
  const login = useSession((s) => s.login);
  const resetOnboarding = useOnboarding((s) => s.reset);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const submit = () => {
    const e: typeof errors = {};
    if (!isEmail(email)) e.email = "Format email belum benar";
    if (!password) e.password = "Isi password";
    setErrors(e);
    if (Object.keys(e).length) return;
    // TODO(integrasi): login ke backend, lalu arahkan sesuai status pendaftaran.
    login({ fullName: "Rina Lestari", email: email.trim() }); // nama dummy
    router.replace("/home");
  };

  return (
    <Screen footer={<Button title="Masuk" onPress={submit} testID="btn-submit-login" />}>
      <View style={{ paddingTop: 20, gap: 14 }}>
        <Logo large />
        <ScreenTitle title="Masuk ke wondr merchant" subtitle="Pakai email dan password yang dibuat saat pendaftaran." />
      </View>

      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        placeholder="nama@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="username"
      />
      <TextField label="Password" value={password} onChangeText={setPassword} error={errors.password} password autoComplete="current-password" />

      <Button
        title="Lupa password?"
        variant="link"
        style={{ alignSelf: "flex-end" }}
        // TODO(milestone): halaman lupa password.
        onPress={() => Alert.alert("Lupa password", "Fitur reset password ada di milestone berikutnya.")}
      />

      <View style={{ flex: 1 }} />
      <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 4 }}>
        <AppText variant="small">Belum punya akun?</AppText>
        <Button
          title="Daftar jadi merchant"
          variant="link"
          testID="btn-register"
          onPress={() => {
            resetOnboarding();
            router.push("/register/account");
          }}
        />
      </View>
    </Screen>
  );
}
