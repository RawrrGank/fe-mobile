import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useRef, useState } from "react";
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText, Button, Logo, TextField } from "@/components/ui";
import { useKeyboardVisible } from "@/hooks/use-keyboard-visible";
import { errorMessage } from "@/lib/errors";
import { isEmail, outletCodePattern } from "@/lib/validation";
import { auth } from "@/services/auth";
import { ApiError, useMock } from "@/services/http";
import { useDevice } from "@/store/device-store";
import { useOnboarding } from "@/store/onboarding-store";
import { useAuthStore } from "@/store/session-store";
import { colors, fonts, radius } from "@/theme";

type Tab = "owner" | "cashier";

/** Login with two tabs (AUTH-07): Pemilik (email + password) and Kasir (username + password, AUTH-08). */
export default function Login() {
  const login = useAuthStore((s) => s.login);
  const resetOnboarding = useOnboarding((s) => s.reset);
  const [tab, setTab] = useState<Tab>("owner");
  const [outletCode, setOutletCode] = useState(() => useDevice.getState().outletCode);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [passwords, setPasswords] = useState<Record<Tab, string>>({ owner: "", cashier: "" });
  const password = passwords[tab];
  const [errors, setErrors] = useState<{ email?: string; username?: string; outletCode?: string; password?: string }>({});

  // Layar ini tetap terpasang di belakang Lupa password; tanpa ini password baru tersambung ke yang lama.
  useFocusEffect(useCallback(() => () => setPasswords({ owner: "", cashier: "" }), []));
  const rememberedCode = useDevice((s) => s.outletCode);

  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);

  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const keyboardOpen = useKeyboardVisible();
  // Short phones and an open keyboard get the slim brand header so the form keeps its room.
  const compact = keyboardOpen || height < 640;
  const artSize = Math.min(128, Math.round(width * 0.32));

  const submit = async () => {
    if (submitting.current) return;
    const e: typeof errors = {};
    if (tab === "owner" && !isEmail(email)) e.email = "Format email belum benar";
    const code = outletCode.trim().toLowerCase();
    if (tab === "cashier" && !outletCodePattern.test(code)) e.outletCode = "Isi kode outlet, misalnya k7q2-01";
    if (tab === "cashier" && !username.trim()) e.username = "Isi username kasir";
    if (!password) e.password = "Isi password";
    setErrors(e);
    if (Object.keys(e).length) return;
    submitting.current = true;
    setBusy(true);
    try {
      if (tab === "cashier") {
        const { user, tokens } = await auth.cashierLogin({ outletCode: code, username: username.trim().toLowerCase(), password });
        useDevice.getState().rememberOutletCode(code);
        resetOnboarding();
        await login({
          id: user.id,
          outlet: user.outlet,
          fullName: user.name,
          email: "",
          role: "CASHIER",
          username: user.username ?? username.trim(),
          mustChangePassword: !!user.mustChangePassword,
          maxDiscountPercent: user.maxDiscountPercent,
        }, tokens);
        router.replace(user.mustChangePassword ? "/change-password" : "/kasir");
        return;
      }
      const { user, tokens } = await auth.login({ identifier: email.trim(), password });
      const registered = useOnboarding.getState();
      const signedInEmail = user.email ?? email.trim();
      const resumeRegistration = !useMock && !user.merchantId && registered.registrationVerified &&
        registered.email === signedInEmail.toLowerCase();
      if (!resumeRegistration) resetOnboarding();
      useOnboarding.getState().set({
        email: signedInEmail,
        phone: !useMock ? user.phone?.replace(/^(?:\+62|62|0)/, "") ?? (resumeRegistration ? registered.phone : "") : "",
      });
      await login({ id: user.id, fullName: user.name, email: user.email ?? email.trim(), role: "OWNER", merchantAccess: useMock || !!user.merchantId }, tokens);
      router.replace(useMock || user.merchantId ? "/home" : "/onboarding/status");
    } catch (error) {
      if (tab === "owner" && error instanceof ApiError && error.code === "ACCOUNT_NOT_VERIFIED") {
        const address = email.trim().toLowerCase();
        if (useOnboarding.getState().email !== address) resetOnboarding();
        useOnboarding.getState().set({ email: address, passwordSet: true, registrationVerified: false });
        router.push({ pathname: "/register/otp", params: { resume: "1" } });
      } else if (error instanceof ApiError && error.code === "ACCOUNT_LOCKED") {
        const minutes = Math.max(1, Math.ceil((error.retryAfterSeconds ?? 900) / 60));
        const help = tab === "cashier" ? " Kamu juga bisa meminta bantuan pemilik usaha." : "";
        Alert.alert("Akun terkunci sementara", `Coba lagi dalam ${minutes} menit.${help}`);
      } else if (tab === "cashier" && error instanceof ApiError && error.code === "INVALID_CREDENTIALS") {
        Alert.alert("Gagal masuk", "Kode outlet, username, atau password salah. Periksa kode outletnya lebih dulu.");
      } else if (tab === "cashier" && error instanceof ApiError && error.code === "OUTLET_INACTIVE") {
        Alert.alert("Outlet tidak aktif", "Hubungi pemilik usaha.");
      } else {
        Alert.alert("Gagal masuk", errorMessage(error));
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SafeAreaView edges={["top"]} style={styles.root}>
        {/* Edge-to-edge Android no longer resizes the window for the keyboard, so pad on both platforms. */}
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <Animated.View layout={LinearTransition.duration(220)} style={compact ? styles.bandCompact : styles.band}>
            {compact ? (
              <Animated.View entering={FadeIn.duration(200)} style={styles.logoRow}>
                <Logo variant="white" width={140} />
                <View style={styles.smallBars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <View style={[styles.smallBar, { width: 36 }]} />
                  <View style={[styles.smallBar, { width: 22, backgroundColor: colors.lime }]} />
                </View>
              </Animated.View>
            ) : (
              <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)} style={{ flex: 1 }}>
                {/* Drawn first so the illustration sits on top of the chip. */}
                <View style={styles.bars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <View style={[styles.bar, { width: 96 }]} />
                  <View style={[styles.bar, { width: 64, opacity: 0.7 }]} />
                  <View style={[styles.bar, { width: 36, opacity: 0.45 }]} />
                </View>
                <View style={styles.chip} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
                <Logo variant="white" width={156} />
                <View style={styles.taglineRow}>
                  <AppText style={styles.tagline} color={colors.white}>
                    Terima QRIS dan Pantau Penjualan Tokomu.
                  </AppText>
                  <Image
                    source={require("../../../assets/images/login-illustration.svg")}
                    style={{ width: artSize, height: artSize }}
                    contentFit="contain"
                    accessible={false}
                  />
                </View>
              </Animated.View>
            )}
          </Animated.View>

          <View style={styles.sheet}>
            <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <AppText accessibilityRole="header" style={styles.title}>Masuk ke wondr merchant</AppText>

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
                  hint={useMock ? "Demo: rina@kopisenja.id · Pemilik123!" : undefined}
                />
              ) : (
                <>
                <TextField label="Kode outlet" value={outletCode} onChangeText={setOutletCode}
                  autoCapitalize="none" autoCorrect={false} maxLength={7} placeholder="k7q2-01" error={errors.outletCode}
                  hint={outletCode && outletCode === rememberedCode ? "Terisi dari login terakhir. Ganti bila outletmu berbeda." : undefined} />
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
                </>
              )}
              <TextField key={tab} label="Password" value={password} onChangeText={(value) => setPasswords((current) => ({ ...current, [tab]: value }))} error={errors.password} password autoComplete="current-password" />

              {tab === "owner" ? <Button
                title="Lupa password?"
                variant="link"
                style={{ alignSelf: "flex-end", height: 44 }}
                disabled={busy}
                onPress={() => router.push({ pathname: "/forgot-password", params: { email: email.trim() } })}
              /> : (
                <AppText variant="caption" color={colors.muted}>Lupa password? Minta pemilik usaha mengatur ulang password akun kasirmu.</AppText>
              )}
            </ScrollView>

            <View style={[styles.footer, { paddingBottom: keyboardOpen ? 12 : Math.max(insets.bottom, 12) }]}>
              <Button title="Masuk" disabled={busy} onPress={submit} testID="btn-submit-login" />
              {tab === "owner" ? <View style={styles.registerRow}>
                <AppText variant="small" color={colors.muted}>Belum punya akun?</AppText>
                <Button
                  title="Daftar jadi merchant"
                  variant="link"
                  testID="btn-register"
                  style={{ height: 44, alignSelf: "center" }}
                  onPress={() => {
                    resetOnboarding();
                    router.push("/register/account");
                  }}
                />
              </View> : null}
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const SHEET_OVERLAP = 30;

// Positions follow the approved mockup (canvas "Konsep 2"), measured from the logo's top edge.
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.tealDeep },
  band: { height: 276, paddingHorizontal: 24, paddingTop: 16, overflow: "hidden" },
  bandCompact: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 12 + SHEET_OVERLAP, overflow: "hidden" },
  logoRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  // Teal bars from the logo's underline and the lime "merchant" chip, both bleeding off the right edge
  // (negative offsets cancel the band's horizontal padding).
  bars: { position: "absolute", right: -24, top: 12, alignItems: "flex-end", gap: 10 },
  bar: { height: 12, borderRadius: 3, backgroundColor: colors.teal },
  chip: { position: "absolute", right: -84, top: 174, width: 150, height: 56, borderRadius: radius.lg, backgroundColor: colors.lime },
  smallBars: { flexDirection: "row", alignItems: "center", gap: 6 },
  smallBar: { height: 8, borderRadius: 2, backgroundColor: colors.teal },
  // Tagline and illustration side by side; `gap` is the space between them.
  taglineRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 20, marginRight: -12 },
  tagline: { flex: 1, fontFamily: fonts.extrabold, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  sheet: {
    flex: 1,
    marginTop: -SHEET_OVERLAP,
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  form: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 8, gap: 14 },
  title: { fontFamily: fonts.extrabold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  seg: { flexDirection: "row", padding: 4, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderStrong },
  segBtn: { flex: 1, height: 44, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: colors.lime },
  footer: { paddingHorizontal: 24, paddingTop: 12, gap: 4, backgroundColor: colors.white },
  registerRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 4 },
});
