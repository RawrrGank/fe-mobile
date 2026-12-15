import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Alert } from "react-native";

import { Button, Notice, PasswordRules, Screen, ScreenTitle, TextField } from "@/components/ui";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { isEmail, passwordRules } from "@/lib/validation";
import { DEMO_RESET_OTP } from "@/mocks/auth";
import { auth } from "@/services/auth";
import { ApiError, useMock } from "@/services/http";

export default function ForgotPassword() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(typeof params.email === "string" ? params.email : "");
  const [sentTo, setSentTo] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);

  function editEmail() {
    setSentTo("");
    setOtp("");
    setPassword("");
    setConfirm("");
    setErrors({});
  }

  async function submit(action: "send" | "reset") {
    if (submitting.current) return;
    const address = sentTo || email.trim().toLowerCase();
    const validation: Record<string, string> = {};
    if (!isEmail(address)) validation.email = "Format email belum benar";
    if (action === "reset") {
      if (!/^\d{6}$/.test(otp)) validation.otp = "Masukkan 6 digit kode OTP";
      if (!passwordRules(password).every((rule) => rule.ok)) validation.newPassword = "Password belum memenuhi semua syarat";
      if (confirm !== password) validation.confirm = "Konfirmasi password tidak sama";
    }
    setErrors(validation);
    if (Object.keys(validation).length) return;

    submitting.current = true;
    setBusy(true);
    try {
      if (action === "send") {
        await auth.forgotPassword(address);
        setSentTo(address);
        setOtp("");
      } else {
        await auth.resetPassword({ email: address, otp, newPassword: password });
        Alert.alert("Password diubah", "Masuk dengan password baru.");
        if (router.canGoBack()) router.back();
        else router.replace("/login");
      }
    } catch (error) {
      const details = fieldErrors(error);
      if (error instanceof ApiError && ["OTP_EXPIRED", "OTP_INVALID", "OTP_ALREADY_USED"].includes(error.code ?? "")) {
        setErrors({ otp: errorMessage(error) });
      } else if (Object.keys(details).length) {
        setErrors(details);
      } else {
        Alert.alert(action === "send" ? "Gagal mengirim kode" : "Gagal mengatur ulang password", errorMessage(error));
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  function back() {
    if (submitting.current) return;
    if (sentTo) editEmail();
    else if (router.canGoBack()) router.back();
    else router.replace("/login");
  }

  return (
    <Screen title="Lupa Password" back={back} footer={
      <Button
        title={sentTo ? "Simpan Password Baru" : "Kirim Kode OTP"}
        onPress={() => void submit(sentTo ? "reset" : "send")}
        loading={busy}
      />
    }>
      <ScreenTitle
        title={sentTo ? "Buat password baru" : "Pulihkan akun pemilik"}
        subtitle={sentTo
          ? `Jika ${sentTo} terdaftar, kode OTP dikirim ke email tersebut. Kode berlaku 15 menit dan hanya bisa digunakan sekali.`
          : "Masukkan email akun pemilik untuk menerima kode OTP."}
      />
      {sentTo ? (
        <>
          {useMock ? <Notice tone="info">Kode OTP demo {DEMO_RESET_OTP}</Notice> : null}
          <TextField label="Kode OTP" value={otp} onChangeText={(value) => setOtp(value.replace(/\D/g, ""))}
            error={errors.otp} keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" editable={!busy} />
          <TextField label="Password baru" value={password} onChangeText={setPassword}
            error={errors.newPassword} password autoComplete="new-password" maxLength={12} editable={!busy} />
          <PasswordRules value={password} />
          <TextField label="Konfirmasi password baru" value={confirm} onChangeText={setConfirm}
            error={errors.confirm} password autoComplete="new-password" maxLength={12} editable={!busy} />
          <Button title="Kirim ulang kode" variant="link" disabled={busy} onPress={() => void submit("send")} />
        </>
      ) : (
        <TextField label="Email pemilik" value={email} onChangeText={setEmail} error={errors.email}
          keyboardType="email-address" autoComplete="email" autoCapitalize="none" autoCorrect={false} editable={!busy} />
      )}
    </Screen>
  );
}
