import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Alert } from "react-native";

import { AppText, Button, Notice, PhonePrefix, Screen, ScreenTitle, TextField } from "@/components/ui";
import { mmss, useCountdown } from "@/hooks/use-countdown";
import { useStepNav } from "@/hooks/use-step-nav";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { onlyDigits } from "@/lib/format";
import { ApiError, useMock } from "@/services/http";
import { onboarding } from "@/services/onboarding";
import { useOnboarding } from "@/store/onboarding-store";
import { colors, fonts } from "@/theme";

/** Why the rekening cannot be sent yet; undefined when it can. */
const accountProblem = (value: string) => {
  if (!value) return "Isi nomor rekening dulu.";
  if (useMock) return value.length === 10 ? undefined : `Nomor rekening harus 10 digit, baru terisi ${value.length}.`;
  return value.length >= 6 && value.length <= 20 ? undefined : "Nomor rekening harus 6 sampai 20 digit.";
};

const phoneProblem = (value: string) => {
  if (!value) return "Isi nomor HP dulu.";
  if (!value.startsWith("8")) return "Nomor HP harus diawali 8, contoh 812 3456 7890.";
  if (value.length < 9) return "Nomor HP belum lengkap, minimal 9 digit.";
  return /^8[0-9]{8,13}$/.test(value) ? undefined : "Nomor HP terlalu panjang, maksimal 14 digit.";
};

/** Step 1 — prototype `onb-rek`: rekening aktif + Nomor HP. */
export default function AccountStep() {
  const o = useOnboarding();
  const { next, fromReview } = useStepNav();
  const [rek, setRek] = useState(o.accountNumber);
  const [phone, setPhone] = useState(o.phone);
  const [errors, setErrors] = useState<{ rek?: string; phone?: string }>({});
  const [message, setMessage] = useState<string>();
  const [retryAt, setRetryAt] = useState<string>();
  const retryIn = useCountdown(retryAt);
  const checking = useRef(false);
  const focus = useRef(0);
  const [busy, setBusy] = useState(false);

  useFocusEffect(useCallback(() => () => {
    focus.current += 1;
  }, []));

  const submit = async () => {
    if (checking.current || retryIn > 0) return;
    // The button stays tappable so that a tap can say what is still wrong.
    const problems = { rek: accountProblem(rek), phone: phoneProblem(phone) };
    setErrors(problems);
    if (problems.rek || problems.phone) return;
    setMessage(undefined);
    checking.current = true;
    setBusy(true);
    const screen = focus.current;
    try {
      const result = await onboarding.checkBankAccount({ accountNumber: rek, phone: `0${phone}` });
      if (screen !== focus.current) return;
      switch (result.status) {
        case "NOT_FOUND":
          return setErrors({ rek: "Rekening tidak terdaftar atau sudah tidak aktif." });
        case "ALREADY_LINKED":
          return setErrors({ rek: "Rekening ini sudah digunakan oleh merchant lain." });
        case "VALID":
          if (result.phoneMatches !== null && typeof result.phoneMatches !== "boolean") {
            throw new Error("Hasil pengecekan nomor HP tidak tersedia.");
          }
          break;
        default:
          throw new Error("Hasil pengecekan rekening tidak tersedia.");
      }

      const changed = rek !== o.accountNumber || phone !== o.phone;
      const phoneUpdatedDigitally = !changed && o.phoneUpdatedDigitally;
      o.set({
        accountNumber: rek,
        phone,
        holderNameMasked: result.phoneMatches === false ? null : result.holderNameMasked,
        bankAccountChecked: result.phoneMatches !== false || phoneUpdatedDigitally,
        phoneUpdatedDigitally,
        ...(!useMock && changed && !fromReview ? { passwordSet: false, registrationVerified: false } : {}),
      });
      if (result.phoneMatches === false && !phoneUpdatedDigitally) router.push("/register/phone-mismatch");
      else next(2);
    } catch (error) {
      if (screen !== focus.current) return;
      const fields = fieldErrors(error);
      if (fields.accountNumber || fields.phone) {
        setErrors({ rek: fields.accountNumber, phone: fields.phone });
      } else {
        setMessage(error instanceof ApiError && error.status === 429
          ? "Terlalu banyak percobaan. Coba lagi nanti." : errorMessage(error));
      }
      if (error instanceof ApiError && error.status === 429 && error.retryAfterSeconds) {
        setRetryAt(new Date(Date.now() + error.retryAfterSeconds * 1000).toISOString());
      }
    } finally {
      checking.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen
      back
      step={1}
      footer={<Button title={fromReview ? "Simpan" : "Lanjut"} loading={busy} disabled={retryIn > 0} onPress={submit} testID="btn-next" />}
    >
      <ScreenTitle
        title="Isi data rekening aktif"
        subtitle={
          <AppText style={{ fontSize: 12.5, lineHeight: 18 }} color={colors.muted}>
            Nantinya, rekening ini akan jadi penerima pemindahan dana{" "}
            <AppText style={{ fontSize: 12.5, fontStyle: "italic" }} color={colors.muted}>
              (settlement)
            </AppText>
            .{" "}
            <AppText
              style={{ fontSize: 12.5, fontFamily: fonts.bold, textDecorationLine: "underline" }}
              color={colors.orange}
              onPress={() => Alert.alert("Ketentuan jenis rekening", "Gunakan rekening BNI wondr simulasi yang didaftarkan admin, masih aktif, belum dipakai merchant lain, dan atas nama pemilik sesuai KTP.")}
            >
              Cek ketentuan jenis rekening
            </AppText>
          </AppText>
        }
      />

      <TextField
        label="Nomor rekening"
        value={rek}
        onChangeText={(t) => {
          setRek(onlyDigits(t));
          setErrors((current) => ({ ...current, rek: undefined }));
        }}
        // Leaving a filled field checks it at once; an untouched one is left alone until "Lanjut".
        onBlur={() => { if (rek) setErrors((current) => ({ ...current, rek: accountProblem(rek) ?? current.rek })); }}
        error={errors.rek}
        placeholder={useMock ? "10 digit rekening BNI" : "Nomor rekening BNI"}
        keyboardType="number-pad"
        maxLength={useMock ? 10 : 20}
        disabled={busy}
      />
      <TextField
        label="Nomor HP"
        value={phone}
        onChangeText={(t) => {
          setPhone(onlyDigits(t).replace(/^(?:62|0+)/, ""));
          setErrors((current) => ({ ...current, phone: undefined }));
        }}
        onBlur={() => { if (phone) setErrors((current) => ({ ...current, phone: phoneProblem(phone) ?? current.phone })); }}
        error={errors.phone}
        hint="Pastiin nomornya yang digunakan saat buat rekening."
        placeholder="812 3456 7890"
        keyboardType="number-pad"
        maxLength={16}
        disabled={busy || (!useMock && fromReview && !!o.phone)}
        autoComplete="tel"
        prefix={<PhonePrefix />}
      />

      {message ? <Notice tone="err">{message}</Notice> : null}
      {retryIn > 0 ? <AppText variant="small">Coba lagi dalam {mmss(retryIn)}.</AppText> : null}

      {o.phoneUpdatedDigitally ? (
        <Notice tone="ok" icon="check">
          Simulasi pembaruan nomor HP selesai.
        </Notice>
      ) : null}
    </Screen>
  );
}
