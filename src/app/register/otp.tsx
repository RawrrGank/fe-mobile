import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Alert, View } from "react-native";

import { OtpInput } from "@/components/register";
import { AppText, Button, Screen, ScreenTitle } from "@/components/ui";
import { mmss, useCountdown } from "@/hooks/use-countdown";
import { errorMessage } from "@/lib/errors";
import { onlyDigits } from "@/lib/format";
import { mockRegistrationCode } from "@/mocks/auth";
import { auth } from "@/services/auth";
import { ApiError, useMock } from "@/services/http";
import { useOnboarding } from "@/store/onboarding-store";
import { colors } from "@/theme";

const RESEND_SECONDS = 90;
const plus = (s: number) => new Date(Date.now() + s * 1000).toISOString();

export default function OtpStep() {
  const { resume } = useLocalSearchParams<{ resume?: string }>();
  const email = useOnboarding((s) => s.email);
  const registrationVerified = useOnboarding((s) => s.registrationVerified);
  const [code, setCode] = useState("");
  const [resendAt, setResendAt] = useState(() => resume === "1" ? undefined : plus(RESEND_SECONDS));
  const left = useCountdown(resendAt);
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);

  const submitOtp = async (resend: boolean) => {
    if (submitting.current || (resend && left > 0)) return;
    setTried(!resend);
    if (!resend && code.length !== 6) return;
    submitting.current = true;
    setBusy(true);
    try {
      if (resend) {
        await auth.resendOtp(email);
        setResendAt(plus(RESEND_SECONDS));
        setCode("");
      } else {
        await auth.verifyOtp(email, code);
        if (useMock) {
          useOnboarding.getState().set({ registrationVerified: true });
          router.replace("/onboarding/submission-type");
        } else {
          useOnboarding.getState().set({ registrationVerified: true });
        }
      }
    } catch (error) {
      if (resend && error instanceof ApiError && error.status === 429 && error.retryAfterSeconds) {
        setResendAt(plus(error.retryAfterSeconds));
      }
      Alert.alert("OTP", errorMessage(error));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  if (!useMock && registrationVerified) {
    return (
      <Screen step={4} footer={<Button title="Masuk" onPress={() => router.dismissTo("/login")} />}>
        <ScreenTitle title="Email sudah terverifikasi" subtitle="Masuk untuk melanjutkan pengajuan merchant." />
      </Screen>
    );
  }

  return (
    <Screen back step={4} footer={<Button title="Verifikasi" loading={busy} onPress={() => void submitOtp(false)} testID="btn-next" />}>
      <ScreenTitle
        title="Cek email kamu"
        subtitle={
          <AppText variant="small" color={colors.muted}>
            Masukkan kode OTP 6 digit yang dikirim ke{" "}
            <AppText variant="small" weight="bold">{email}</AppText>.
          </AppText>
        }
      />

      {useMock ? <AppText variant="caption">Kode demo {mockRegistrationCode(email) ?? "–"}</AppText> : null}
      <OtpInput value={code} onChange={(value) => setCode(onlyDigits(value).slice(0, 6))} />
      {tried && code.length !== 6 ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">Masukkan 6 digit kode OTP.</AppText> : null}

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
          disabled={busy || left > 0}
          onPress={() => void submitOtp(true)}
          style={{ alignSelf: "center", opacity: left > 0 ? 0.5 : 1 }}
        />
      </View>
    </Screen>
  );
}
