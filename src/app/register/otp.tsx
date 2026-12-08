import { router } from "expo-router";
import { useState } from "react";
import { Platform, StyleSheet, TextInput, View } from "react-native";

import { AppText, Button, Screen, ScreenTitle } from "@/components/ui";
import { mmss, useCountdown } from "@/hooks/use-countdown";
import { onlyDigits } from "@/lib/format";
import { useOnboarding } from "@/store/onboarding-store";
import { colors, fonts } from "@/theme";

const RESEND_SECONDS = 90;
const plus = (s: number) => new Date(Date.now() + s * 1000).toISOString();

/** Step 3 — prototype `onb-otp`: 6-digit code (WhatsApp), one wide input with letter spacing. */
export default function OtpStep() {
  const phone = useOnboarding((s) => s.phone);
  const [code, setCode] = useState("");
  const [focused, setFocused] = useState(false);
  const [resendAt, setResendAt] = useState(() => plus(RESEND_SECONDS));
  const left = useCountdown(resendAt);

  // TODO(integrasi): verifikasi kode OTP. Sementara 6 digit apa saja diterima (seperti prototype).
  const verify = () => router.push("/register/password");

  return (
    <Screen back step={3} footer={<Button title="Verifikasi" disabled={code.length !== 6} onPress={verify} testID="btn-next" />}>
      <ScreenTitle
        title="Cek WhatsApp kamu ya!"
        subtitle={`Masukin kode OTP 6 digit yang dikirim ke nomor +62${phone.slice(0, 3)}*****${phone.slice(-3)}`}
      />

      <TextInput
        value={code}
        onChangeText={(t) => setCode(onlyDigits(t).slice(0, 6))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        autoComplete="sms-otp"
        textContentType="oneTimeCode"
        maxLength={6}
        autoFocus
        accessibilityLabel="Kode OTP"
        testID="otp-input"
        style={[styles.otp, focused && { borderBottomColor: colors.teal }]}
      />

      <View style={{ alignItems: "center", gap: 4 }}>
        <AppText variant="small" center>
          Kirim ulang kode dalam{" "}
          <AppText variant="small" weight="bold" color={colors.success}>
            {mmss(left)}
          </AppText>
        </AppText>
        <Button
          title="Kirim ulang kode"
          variant="link"
          disabled={left > 0}
          // TODO(integrasi): kirim ulang OTP.
          onPress={() => setResendAt(plus(RESEND_SECONDS))}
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
