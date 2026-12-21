import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert, BackHandler, StyleSheet, View } from "react-native";

import { OtpBoxes } from "@/components/auth";
import { AppText, Button, Notice, PasswordRules, Screen, ScreenTitle, TextField } from "@/components/ui";
import { mmss, useCountdown } from "@/hooks/use-countdown";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { isEmail, passwordRules } from "@/lib/validation";
import { DEMO_RESET_OTP } from "@/mocks/auth";
import { auth } from "@/services/auth";
import { ApiError, useMock } from "@/services/http";
import { colors, fonts } from "@/theme";

/** AUTH-04: the reset code lasts 15 minutes and works once. */
const CODE_SECONDS = 15 * 60;
// Client-side pause between resends; the backend still enforces its own limit (OTP_RESEND_LIMIT / 429).
const RESEND_SECONDS = 60;
const OTP_ERRORS = ["OTP_EXPIRED", "OTP_INVALID", "OTP_ALREADY_USED"];

type Step = 1 | 2 | 3 | "done";
const plus = (s: number) => new Date(Date.now() + s * 1000).toISOString();

function maskEmail(address: string) {
  const [name, domain] = address.split("@");
  return name && domain ? `${name[0]}•••@${domain}` : address;
}

export default function ForgotPassword() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [step, setStep] = useState<Step>(1);
  const [email, setEmail] = useState(typeof params.email === "string" ? params.email : "");
  const [sentTo, setSentTo] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [expiresAt, setExpiresAt] = useState<string>();
  const [resendAt, setResendAt] = useState<string>();
  const codeLeft = useCountdown(expiresAt);
  const resendLeft = useCountdown(resendAt);
  const submitting = useRef(false);

  async function run(task: () => Promise<void>, failTitle: string) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    try {
      await task();
    } catch (error) {
      const details = fieldErrors(error);
      if ((error instanceof ApiError && OTP_ERRORS.includes(error.code ?? "")) || details.otp) {
        setErrors({ otp: details.otp || errorMessage(error) });
        setOtp("");
        setStep((current) => current === 3 ? 2 : current);
      } else if (error instanceof ApiError && error.status === 429 && error.retryAfterSeconds) {
        setResendAt(plus(error.retryAfterSeconds));
        Alert.alert(failTitle, errorMessage(error));
      } else if (Object.keys(details).length) {
        setErrors(details);
      } else {
        Alert.alert(failTitle, errorMessage(error));
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  const sendCode = (address: string) => run(async () => {
    await auth.forgotPassword(address);
    setSentTo(address);
    setOtp("");
    setErrors({});
    setExpiresAt(plus(CODE_SECONDS));
    setResendAt(plus(RESEND_SECONDS));
    setStep(2);
  }, "Gagal mengirim kode");

  function submitEmail() {
    const address = email.trim().toLowerCase();
    if (!isEmail(address)) return setErrors({ email: "Format email belum benar" });
    void sendCode(address);
  }

  function changeOtp(value: string) {
    setOtp(value);
    setErrors((current) => ({ ...current, otp: "" }));
  }

  function otpError() {
    if (!/^\d{6}$/.test(otp)) return "Masukkan kode 6 angka";
    if (!expiresAt || Date.parse(expiresAt) <= Date.now()) return "Kode sudah kedaluwarsa. Kirim ulang kode.";
  }

  function verifyCode() {
    if (submitting.current) return;
    const error = otpError();
    if (error) return setErrors({ otp: error });
    void run(async () => {
      await auth.verifyPasswordResetOtp(sentTo, otp);
      setErrors({});
      setStep(3);
    }, "Gagal memverifikasi kode");
  }

  function savePassword() {
    if (submitting.current) return;
    const codeError = otpError();
    if (codeError) {
      setErrors({ otp: codeError });
      setStep(2);
      return;
    }
    const validation: Record<string, string> = {};
    if (!passwordRules(password).every((rule) => rule.ok)) validation.newPassword = "Password belum memenuhi semua syarat";
    if (confirm !== password) validation.confirm = "Konfirmasi password tidak sama";
    setErrors(validation);
    if (Object.keys(validation).length) return;
    void run(async () => {
      await auth.resetPassword({ email: sentTo, otp, newPassword: password });
      setOtp("");
      setPassword("");
      setConfirm("");
      setStep("done");
    }, "Gagal mengatur ulang password");
  }

  function goToLogin() {
    if (submitting.current) return;
    if (router.canGoBack()) router.back();
    else router.replace("/login");
  }

  function changeEmail() {
    if (submitting.current) return;
    setErrors({});
    setOtp("");
    setPassword("");
    setConfirm("");
    setStep(1);
  }

  function backToCode() {
    if (submitting.current) return;
    setErrors({});
    setStep(2);
  }

  useEffect(() => {
    if (step !== 2 && step !== 3) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (step === 3) backToCode();
      else changeEmail();
      return true;
    });
    return () => sub.remove();
  }, [step]);

  if (step === "done") {
    return (
      <Screen>
        <View style={styles.done}>
          <View style={styles.doneIcon}>
            <AppText style={styles.doneMark}>✓</AppText>
          </View>
          <AppText accessibilityRole="header" style={styles.doneTitle}>Password diubah</AppText>
          <AppText center color={colors.muted}>Masuk dengan password baru.</AppText>
          <Button title="Masuk sekarang" onPress={goToLogin} style={styles.doneButton} testID="btn-reset-done" />
        </View>
      </Screen>
    );
  }

  const passwordOk = passwordRules(password).every((rule) => rule.ok);
  const matches = !!confirm && confirm === password;

  return (
    <Screen back={step === 3 ? backToCode : step === 2 ? changeEmail : goToLogin} step={step} totalSteps={3}>
      {step === 1 ? (
        <>
          <ScreenTitle title="Pulihkan akun pemilik" subtitle="Kami kirim kode 6 angka ke email akun pemilik." />
          <TextField label="Email pemilik" value={email} onChangeText={(v) => { setEmail(v); setErrors({}); }} error={errors.email}
            keyboardType="email-address" autoComplete="email" autoCapitalize="none" autoCorrect={false} editable={!busy} />
          <Button title="Kirim kode" onPress={submitEmail} loading={busy} testID="btn-send-code" />
        </>
      ) : null}

      {step === 2 ? (
        <>
          <ScreenTitle
            title="Masukkan kode"
            subtitle={
              <AppText variant="small" color={colors.muted}>
                Jika <AppText variant="small" weight="bold">{maskEmail(sentTo)}</AppText> terdaftar, kode dikirim ke sana.
              </AppText>
            }
          />
          <Button title="Ganti email" variant="link" onPress={changeEmail} disabled={busy} style={styles.linkStart} />
          {useMock ? <Notice tone="info">{`Kode OTP demo ${DEMO_RESET_OTP}`}</Notice> : null}
          <OtpBoxes value={otp} onChange={changeOtp} error={!!errors.otp} editable={!busy} />
          {errors.otp ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">{errors.otp}</AppText> : null}
          <AppText variant="small" color={colors.muted}>
            {codeLeft > 0 ? `Kode berlaku ${mmss(codeLeft)} lagi dan hanya bisa dipakai sekali.` : "Kode sudah kedaluwarsa."}
          </AppText>
          <Button
            title={resendLeft > 0 ? `Kirim ulang dalam ${resendLeft} detik` : "Kirim ulang kode"}
            variant="link"
            disabled={busy || resendLeft > 0}
            onPress={() => void sendCode(sentTo)}
            style={styles.linkStart}
          />
          <Button title="Verifikasi kode" onPress={verifyCode} loading={busy}
            disabled={otp.length !== 6 || codeLeft === 0} testID="btn-verify-reset-code" />
        </>
      ) : null}

      {step === 3 ? (
        <>
          <ScreenTitle title="Buat password baru" />
          <TextField label="Password baru" value={password}
            onChangeText={(v) => { setPassword(v); setErrors((current) => ({ ...current, newPassword: "", confirm: "" })); }}
            error={errors.newPassword} password autoComplete="new-password" editable={!busy} />
          <PasswordRules value={password} />
          <TextField label="Ulangi password baru" value={confirm}
            onChangeText={(v) => { setConfirm(v); setErrors((current) => ({ ...current, confirm: "" })); }}
            error={errors.confirm} password autoComplete="new-password" editable={!busy} />
          {matches && !errors.confirm ? <AppText variant="small" color={colors.success} weight="bold">Cocok ✓</AppText> : null}
          <Button title="Simpan password" onPress={savePassword} loading={busy}
            disabled={!passwordOk || !confirm}
            testID="btn-save-password" />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  done: { alignItems: "center", gap: 8, paddingTop: 64 },
  doneIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.lime, alignItems: "center", justifyContent: "center" },
  doneMark: { fontFamily: fonts.extrabold, fontSize: 30, color: colors.ink },
  doneTitle: { marginTop: 8, fontFamily: fonts.extrabold, fontSize: 20, lineHeight: 26 },
  doneButton: { alignSelf: "stretch", marginTop: 12 },
  linkStart: { alignSelf: "flex-start" },
});
