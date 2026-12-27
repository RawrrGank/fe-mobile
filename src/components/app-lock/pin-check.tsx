import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText, Button, Icon } from "@/components/ui";
import { authenticateBiometric, biometricLabel } from "@/lib/biometrics";
import { MAX_PIN_ATTEMPTS, useAppLock } from "@/store/app-lock-store";
import { colors, fonts } from "@/theme";

import { PinEntry } from "./pin-entry";

/** Memeriksa PIN atau biometrik, untuk membuka aplikasi dan untuk verifikasi ulang aksi sensitif. */
export function PinCheck({ title, subtitle, onPass, onCancel, onLogout }: {
  title: string;
  subtitle: string;
  onPass: () => void;
  onCancel?: () => void;
  /** Keluar akun: `blocked` bila PIN salah terlalu sering. */
  onLogout: (blocked: boolean) => void;
}) {
  const biometric = useAppLock((s) => !!s.record?.biometric && s.record.failed < MAX_PIN_ATTEMPTS);
  const [label, setLabel] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const prompting = useRef(false);
  const passed = useRef(onPass);
  useEffect(() => {
    passed.current = onPass;
    // Biometrik yang selesai setelah layar ini ditutup tidak boleh menyetujui permintaan berikutnya.
    return () => { passed.current = () => undefined; };
  }, [onPass]);

  const scan = useCallback(async () => {
    if (prompting.current) return;
    prompting.current = true;
    try {
      if (!(await authenticateBiometric(title))) return;
      useAppLock.getState().passBiometric();
      passed.current();
    } finally {
      prompting.current = false;
    }
  }, [title]);

  // Biometrik langsung diminta saat layar muncul; bila dibatalkan, keypad tetap siap.
  const asked = useRef(false);
  useEffect(() => {
    if (!biometric || asked.current) return;
    asked.current = true;
    void biometricLabel().then((available) => {
      setLabel(available);
      if (available) void scan();
    });
  }, [biometric, scan]);

  const complete = async (pin: string) => {
    setBusy(true);
    setError("");
    try {
      const result = await useAppLock.getState().checkPin(pin);
      if (result === "ok") return onPass();
      if (result === "blocked") return onLogout(true);
      const left = MAX_PIN_ATTEMPTS - (useAppLock.getState().record?.failed ?? 0);
      setError(`PIN salah. Sisa ${left} percobaan sebelum kamu dikeluarkan dari akun.`);
    } catch {
      setError("PIN belum bisa diperiksa. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  if (forgot) {
    return (
      <View style={styles.forgot}>
        <AppText variant="h1" center>Lupa PIN?</AppText>
        <AppText variant="small" color={colors.muted} center>
          Keluar lalu masuk lagi dengan email dan password untuk membuat PIN baru. Keranjang kasir yang belum dibayar akan dikosongkan.
        </AppText>
        <View style={styles.actions}>
          <Button title="Keluar dan masuk lagi" onPress={() => onLogout(false)} testID="btn-pin-forgot-logout" />
          <Button title="Kembali" variant="outline" onPress={() => setForgot(false)} />
        </View>
      </View>
    );
  }

  return (
    <PinEntry
      title={title}
      subtitle={subtitle}
      error={error}
      busy={busy}
      onComplete={(pin) => void complete(pin)}
      corner={biometric && label ? (
        <Pressable style={styles.corner} disabled={busy} onPress={() => void scan()} accessibilityRole="button" accessibilityLabel={`Pakai ${label}`} testID="btn-pin-biometric">
          <Icon name="shield" size={22} color={colors.tealDeep} />
          <AppText variant="caption" color={colors.tealDeep} style={{ fontFamily: fonts.bold }} numberOfLines={1}>{label}</AppText>
        </Pressable>
      ) : undefined}
      footer={
        <View style={styles.links}>
          <Button title="Lupa PIN" variant="link" disabled={busy} onPress={() => setForgot(true)} testID="btn-pin-forgot" />
          {onCancel ? <Button title="Batal" variant="link" disabled={busy} onPress={onCancel} testID="btn-pin-cancel" /> : null}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  corner: { flex: 1, alignItems: "center", justifyContent: "center", gap: 2 },
  links: { flexDirection: "row", justifyContent: "center", gap: 32 },
  forgot: { flex: 1, backgroundColor: colors.white, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  actions: { width: "100%", maxWidth: 420, gap: 10, paddingTop: 16 },
});
