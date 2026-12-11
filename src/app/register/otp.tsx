import { router } from "expo-router";
import { useRef, useState } from "react";
import { Alert, Platform, StyleSheet, TextInput, View } from "react-native";

import { AppText, Button, Screen, ScreenTitle } from "@/components/ui";
import { mmss, useCountdown } from "@/hooks/use-countdown";
import { onlyDigits } from "@/lib/format";
import { auth } from "@/services/auth";
import { useMock } from "@/services/http";
import { useOnboarding } from "@/store/onboarding-store";
import { colors, fonts } from "@/theme";

const RESEND_SECONDS = 90;
const plus = (s: number) => new Date(Date.now() + s * 1000).toISOString();

/** Step 3 — prototype `onb-otp`: 6-digit email verification code. */
export default function OtpStep() {
  const email = useOnboarding((s) => s.email);
  const [code, setCode] = useState("");
  const [focused, setFocused] = useState(false);
  const [resendAt, setResendAt] = useState(() => plus(RESEND_SECONDS));
  const left = useCountdown(resendAt);
  const submitting = useRef(false);

  const submitOtp = async (resend: boolean) => {
    // TODO(BE): aktifkan alur real setelah urutan registrasi dan OTP disepakati.
    if (!useMock || submitting.current || (resend && left > 0)) return;
    submitting.current = true;
    try {
      if (resend) {
        await auth.resendOtp(email);
        setResendAt(plus(RESEND_SECONDS));
      } else {
        await auth.verifyOtp(email, code);
        router.push("/register/password");
      }
    } catch (error) {
      Alert.alert("OTP", (error as Error).message);
    } finally {
      submitting.current = false;
    }
  };

  return (
    <Screen back step={3} footer={<Button title="Verifikasi" disabled={code.length !== 6} onPress={() => void submitOtp(false)} testID="btn-next" />}>
      <ScreenTitle
        title="Cek email kamu"
        subtitle={
          <AppText variant="small" color={colors.muted}>
            Masukkan kode OTP 6 digit yang dikirim ke{" "}
            <AppText variant="small" weight="bold">{email}</AppText>.
          </AppText>
        }
      />

      <TextInput
        value={code}
        onChangeText={(t) => setCode(onlyDigits(t).slice(0, 6))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        maxLength={6}
        autoFocus
        accessibilityLabel="Kode OTP 6 digit"
        testID="otp-input"
        style={[styles.otp, focused && { borderBottomColor: colors.teal }]}
      />

      <View style={{ alignItems: "center", gap: 4 }}>
        <AppText variant="small" center>
          Belum dapat kode? Cek folder Spam.
        </AppText>
        {left > 0 && (
          <AppText variant="small" center>
            Kirim ulang kode dalam {mmss(left)}
          </AppText>
        )}
        <Button
          title="Kirim ulang kode"
          variant="link"
          disabled={left > 0}
          onPress={() => void submitOtp(true)}
          style={{ alignSelf: "center", opacity: left > 0 ? 0.5 : 1 }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  otp: {
    width: "100%",
    height: 64,
    textAlign: "center",
    fontFamily: fonts.bold,
    fontSize: 28,
    letterSpacing: 22,
    paddingLeft: 22,
    color: colors.ink,
    borderBottomWidth: 2,
    borderBottomColor: colors.borderSoft,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null),
  },
});
