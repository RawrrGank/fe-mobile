import { router } from "expo-router";
import { useState } from "react";
import { Alert } from "react-native";

import { AppText, Button, Notice, PhonePrefix, Screen, ScreenTitle, TextField } from "@/components/ui";
import { DUMMY_ACCOUNT } from "@/mocks/fixtures";
import { useStepNav } from "@/hooks/use-step-nav";
import { onlyDigits } from "@/lib/format";
import { useMock } from "@/services/http";
import { useOnboarding } from "@/store/onboarding-store";
import { colors, fonts } from "@/theme";

/** Step 1 — prototype `onb-rek`: rekening aktif + Nomor HP. */
export default function AccountStep() {
  const o = useOnboarding();
  const { next } = useStepNav();
  const [rek, setRek] = useState(o.accountNumber);
  const [phone, setPhone] = useState(o.phone);
  const [errors, setErrors] = useState<{ rek?: string; phone?: string }>({});

  const submit = () => {
    const e: typeof errors = {};
    if (rek.length !== 10) e.rek = "Nomor rekening BNI harus 10 digit";
    if (phone.length < 9) e.phone = "Isi nomor HP yang terdaftar di rekening";
    setErrors(e);
    if (Object.keys(e).length) return;

    // TODO(BE): sepakati kontrak cek rekening/HP dan ubah urutan/kanal OTP bersama PM.
    if (!useMock) {
      Alert.alert("Pendaftaran belum tersedia", "Verifikasi rekening dan OTP masih menunggu integrasi.");
      return;
    }

    const changed = phone !== o.phone;
    o.set({ accountNumber: rek, phone, phoneUpdatedDigitally: changed ? false : o.phoneUpdatedDigitally });

    // Simulasi pencocokan rekening dan nomor HP.
    const matches = phone === DUMMY_ACCOUNT.registeredPhone;
    if (!matches && (changed || !o.phoneUpdatedDigitally)) router.push("/register/phone-mismatch");
    else next(2);
  };

  return (
    <Screen
      back
      step={1}
      footer={<Button title="Lanjut" disabled={rek.length < 10 || phone.length < 9} onPress={submit} testID="btn-next" />}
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
              // TODO(konten): isi ketentuan jenis rekening dari PO.
              onPress={() => Alert.alert("Ketentuan jenis rekening", "Gunakan rekening tabungan BNI perorangan yang aktif dan atas nama pemilik usaha.")}
            >
              Cek ketentuan jenis rekening
            </AppText>
          </AppText>
        }
      />

      <TextField
        label="Nomor rekening"
        value={rek}
        onChangeText={(t) => setRek(onlyDigits(t))}
        error={errors.rek}
        placeholder="10 digit rekening BNI"
        keyboardType="number-pad"
        maxLength={10}
      />
      <TextField
        label="Nomor HP"
        value={phone}
        onChangeText={(t) => setPhone(onlyDigits(t).replace(/^0+/, ""))}
        error={errors.phone}
        hint="Pastiin nomornya yang digunakan saat buat rekening."
        placeholder="812 3456 7890"
        keyboardType="number-pad"
        maxLength={13}
        autoComplete="tel"
        prefix={<PhonePrefix />}
      />

      {o.phoneUpdatedDigitally ? (
        <Notice tone="ok" icon="check">
          No. HP rekening diperbarui setelah verifikasi KTP dan wajah
        </Notice>
      ) : null}
    </Screen>
  );
}
