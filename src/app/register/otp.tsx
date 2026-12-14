import { router } from "expo-router";
import { useRef, useState } from "react";
import { Alert, View } from "react-native";

import { OtpInput } from "@/components/register";
import { AppText, Button, Screen, ScreenTitle } from "@/components/ui";
import { mmss, useCountdown } from "@/hooks/use-countdown";
import { onlyDigits } from "@/lib/format";
import { auth } from "@/services/auth";
import { useMock } from "@/services/http";
import { useOnboarding } from "@/store/onboarding-store";
import { colors } from "@/theme";

const RESEND_SECONDS = 90;
const plus = (s: number) => new Date(Date.now() + s * 1000).toISOString();

/** Step 3 — prototype `onb-otp`: 6-digit email verification code. */
export default function OtpStep() {
  const email = useOnboarding((s) => s.email);
  const [code, setCode] = useState("");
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

      <OtpInput value={code} onChange={(value) => setCode(onlyDigits(value).slice(0, 6))} />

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
