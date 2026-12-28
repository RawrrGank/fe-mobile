import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText, Button, Icon } from "@/components/ui";
import { authenticateBiometric, biometricLabel } from "@/lib/biometrics";
import { useAppLock } from "@/store/app-lock-store";
import { colors } from "@/theme";

import { PinEntry } from "./pin-entry";

/** 111111, 123456, dan 654321 adalah tebakan pertama siapa pun. */
const isWeakPin = (pin: string) => /^(\d)\1+$/.test(pin) || "0123456789".includes(pin) || "9876543210".includes(pin);

/** Membuat PIN (wajib, dengan tawaran biometrik) atau menggantinya bila `onCancel` diisi. */
export function PinSetup({ owner, onCancel, onLogout }: { owner: string; onCancel?: () => void; onLogout: () => void }) {
  const [first, setFirst] = useState("");
  const [confirmed, setConfirmed] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const save = (pin: string, biometric: boolean) => useAppLock.getState().setPin(owner, pin, biometric);

  const complete = async (pin: string) => {
    setError("");
    if (!first) {
      if (isWeakPin(pin)) setError("PIN terlalu mudah ditebak. Hindari angka kembar atau berurutan.");
      else setFirst(pin);
      return;
    }
    if (pin !== first) {
      setFirst("");
      setError("PIN tidak sama. Buat ulang dari awal.");
      return;
    }
    setBusy(true);
    try {
      if (onCancel) return await save(pin, !!useAppLock.getState().record?.biometric);
      const available = await biometricLabel();
      if (!available) return await save(pin, false);
      setLabel(available);
      setConfirmed(pin);
    } catch {
      setFirst("");
      setError("PIN belum tersimpan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const finish = async (biometric: boolean) => {
    setBusy(true);
    setError("");
    try {
      if (biometric && !(await authenticateBiometric("Aktifkan untuk wondr merchant"))) {
        setError(`${label} belum dikenali. Coba lagi atau lewati dulu.`);
        return;
      }
      await save(confirmed, biometric);
    } catch {
      setError("PIN belum tersimpan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  if (confirmed) {
    return (
      <View style={styles.offer}>
        <Icon name="shield" size={40} color={colors.tealDeep} />
        <AppText variant="h1" center>{`Pakai ${label} juga?`}</AppText>
        <AppText variant="small" color={colors.muted} center>Buka aplikasi dan setujui refund lebih cepat. PIN tetap bisa dipakai kapan saja.</AppText>
        {error ? <AppText variant="small" color={colors.danger} center accessibilityRole="alert">{error}</AppText> : null}
        <View style={styles.actions}>
          <Button title={`Aktifkan ${label}`} loading={busy} onPress={() => void finish(true)} testID="btn-biometric-enable" />
          <Button title="Nanti saja" variant="outline" disabled={busy} onPress={() => void finish(false)} testID="btn-biometric-skip" />
        </View>
      </View>
    );
  }

  return (
    <PinEntry
      key={first ? "repeat" : "new"}
      title={first ? "Ulangi PIN" : onCancel ? "Buat PIN baru" : "Buat PIN aplikasi"}
      subtitle={first ? "Masukkan PIN yang sama sekali lagi." : "6 digit untuk membuka aplikasi, refund, dan ganti rekening. Jangan samakan dengan PIN kartu ATM."}
      error={error}
      busy={busy}
      onComplete={(pin) => void complete(pin)}
      footer={onCancel
        ? <Button title="Batal" variant="link" style={styles.link} onPress={onCancel} testID="btn-pin-cancel" />
        : <Button title="Keluar dari akun" variant="link" style={styles.link} onPress={onLogout} testID="btn-pin-logout" />}
    />
  );
}

const styles = StyleSheet.create({
  offer: { flex: 1, backgroundColor: colors.white, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  actions: { width: "100%", maxWidth: 420, gap: 10, paddingTop: 16 },
  link: { alignSelf: "center" },
});
