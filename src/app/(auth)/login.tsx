import { router } from "expo-router";
import { useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { AppText, Button, Logo, Screen, ScreenTitle, TextField } from "@/components/ui";
import { isEmail } from "@/lib/validation";
import { useOnboarding } from "@/store/onboarding-store";
import { auth } from "@/services/auth";
import { useMock } from "@/services/http";
import { useSession } from "@/store/session-store";
import { colors, fonts, radius } from "@/theme";

type Tab = "owner" | "cashier";

/** Login with two tabs (AUTH-07): Pemilik (email + password) and Kasir (username + password, AUTH-08). */
export default function Login() {
  const login = useSession((s) => s.login);
  const resetOnboarding = useOnboarding((s) => s.reset);
  const [tab, setTab] = useState<Tab>("owner");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [passwords, setPasswords] = useState<Record<Tab, string>>({ owner: "", cashier: "" });
  const password = passwords[tab];
  const [errors, setErrors] = useState<{ email?: string; username?: string; password?: string }>({});

  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (submitting.current) return;
    const e: typeof errors = {};
    if (tab === "owner" && !isEmail(email)) e.email = "Format email belum benar";
    if (tab === "cashier" && !username.trim()) e.username = "Isi username kasir";
    if (!password) e.password = "Isi password";
    setErrors(e);
    if (Object.keys(e).length) return;
    submitting.current = true;
    setBusy(true);
    try {
      if (tab === "cashier") {
        const { user, tokens } = await auth.cashierLogin({ username: username.trim().toLowerCase(), password });
        resetOnboarding();
        login({
          fullName: user.name,
          email: "",
          role: "CASHIER",
          username: user.username ?? username.trim(),
          mustChangePassword: !!user.mustChangePassword,
        }, tokens);
        router.replace(user.mustChangePassword ? "/change-password" : "/kasir");
        return;
      }
      const { user, tokens } = await auth.login({ identifier: email.trim(), password });
      resetOnboarding();
      useOnboarding.getState().set({ email: user.email ?? email.trim() });
      login({ fullName: user.name, email: user.email ?? email.trim(), role: "OWNER" }, tokens);
      router.replace(useMock || user.merchantId ? "/home" : "/onboarding/status");
    } catch (error) {
      Alert.alert("Gagal masuk", (error as Error).message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button title="Masuk" disabled={busy} onPress={submit} testID="btn-submit-login" />}>
      <View style={{ paddingTop: 20, gap: 14 }}>
        <Logo width={192} />
        <ScreenTitle
          title="Masuk ke wondr merchant"
          subtitle={tab === "owner" ? "Pakai email dan password yang dibuat saat pendaftaran." : "Pakai username dan password dari pemilik usaha."}
        />
      </View>

      <View style={styles.seg} accessibilityRole="tablist">
        {([["owner", "Pemilik"], ["cashier", "Kasir"]] as const).map(([key, label]) => (
          <Pressable key={key} disabled={busy} onPress={() => { setTab(key); setErrors({}); }} style={[styles.segBtn, tab === key && styles.segOn]}
            accessibilityRole="tab" accessibilityState={{ selected: tab === key }} testID={`tab-login-${key}`}>
            <AppText style={{ fontFamily: tab === key ? fonts.bold : fonts.regular, fontSize: 14 }} color={tab === key ? colors.ink : colors.muted}>
              {label}
            </AppText>
          </Pressable>
        ))}
      </View>

      {tab === "owner" ? (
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
      ) : (
        <TextField
          label="Username kasir"
          value={username}
          onChangeText={setUsername}
          error={errors.username}
          placeholder="contoh: k7q2.andi"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          hint={useMock ? "Demo: k7q2.andi · Kasir123! (aktifkan Kasir POS dulu dari akun pemilik)" : undefined}
        />
      )}
      <TextField key={tab} label="Password" value={password} onChangeText={(value) => setPasswords((current) => ({ ...current, [tab]: value }))} error={errors.password} password autoComplete="current-password" />

      {tab === "owner" ? <Button
        title="Lupa password?"
        variant="link"
        style={{ alignSelf: "flex-end" }}
        // TODO(milestone): halaman lupa password.
        onPress={() => Alert.alert("Lupa password", "Fitur reset password ada di milestone berikutnya.")}
      /> : (
        <AppText variant="caption" color={colors.muted}>Lupa password? Minta pemilik usaha mengatur ulang password akun kasirmu.</AppText>
      )}

      <View style={{ flex: 1 }} />
      {tab === "owner" ? <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 4 }}>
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
      </View> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: "row", padding: 4, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderSoft },
  segBtn: { flex: 1, height: 38, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: colors.lime },
});
