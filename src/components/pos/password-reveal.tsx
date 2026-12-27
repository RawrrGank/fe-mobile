import { setStringAsync } from "expo-clipboard";
import { useState } from "react";
import { Pressable, Share, StyleSheet, View } from "react-native";

import { AppText, BottomSheet, Button, Icon, InfoRow, Notice } from "@/components/ui";
import { colors, radius } from "@/theme";
import type { OutletRef } from "@/types";

function CredentialRow({
  label,
  value,
  isPassword = false,
}: {
  label: string;
  value: string;
  isPassword?: boolean;
}) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function copyValue() {
    try {
      const copied = await setStringAsync(value, { android: { isSensitive: isPassword } });
      setCopyStatus(copied ? "copied" : "failed");
    } catch {
      setCopyStatus("failed");
    }
  }

  return (
    <InfoRow
      label={label}
      last={isPassword}
      value={
        <View style={styles.credential}>
          <View style={styles.credentialText}>
            <AppText selectable variant={isPassword ? "h2" : "small"} weight={isPassword ? "extrabold" : "semibold"} style={styles.value}>
              {value}
            </AppText>
            {copyStatus === "failed" && (
              <AppText variant="caption" color={colors.muted} accessibilityLiveRegion="polite" style={styles.value}>
                Gagal menyalin
              </AppText>
            )}
          </View>
          <Pressable
            onPress={copyValue}
            accessibilityRole="button"
            accessibilityLabel={`Salin ${label.toLowerCase()}`}
            accessibilityHint={copyStatus === "copied" ? "Sudah disalin" : undefined}
            style={({ pressed }) => [styles.copyButton, pressed && styles.copyButtonPressed]}
          >
            <Icon name={copyStatus === "copied" ? "check" : "copy"} size={18} color={colors.tealDark} />
          </Pressable>
        </View>
      }
    />
  );
}

/** Shows a cashier's initial password once (AUTH-05, CSH-02). It is not stored in the app. */
export function PasswordReveal({
  visible,
  onClose,
  title,
  outlet,
  username,
  password,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  outlet?: Pick<OutletRef, "name" | "code"> | null;
  username?: string;
  password?: string;
}) {
  const [sharing, setSharing] = useState<"idle" | "confirm" | "failed">("idle");
  const code = outlet?.code.toLowerCase();

  const close = () => {
    setSharing("idle");
    onClose();
  };
  const share = async () => {
    try {
      await Share.share({
        message: [
          `Akun kasir${outlet ? ` ${outlet.name}` : ""}`,
          code ? `Kode outlet: ${code}` : null,
          username ? `Username: ${username}` : null,
          `Password awal: ${password}`,
          "Masuk lewat tab Kasir di aplikasi wondr merchant, lalu ganti password ini.",
        ].filter(Boolean).join("\n"),
      });
      setSharing("idle");
    } catch {
      setSharing("failed");
    }
  };

  return (
    // Not dismissable by tapping outside or Android back: the password is shown only once (T-9).
    <BottomSheet visible={visible} onClose={close} title={title} dismissable={false}>
      <Notice tone="warn" icon="lock">Catat dan berikan ke kasir sekarang. Password ini tidak bisa dilihat lagi.</Notice>
      {visible && (
        <View style={styles.box}>
          {code ? <CredentialRow label="Kode outlet" value={code} /> : null}
          {username ? <CredentialRow label="Username" value={username} /> : null}
          {password ? <CredentialRow label="Password awal" value={password} isPassword /> : <InfoRow label="Password awal" value="—" last />}
        </View>
      )}
      <AppText variant="caption" color={colors.muted}>Kasir wajib mengganti password ini saat login pertama.</AppText>
      {password && sharing !== "idle" ? (
        <Notice tone="warn">
          {sharing === "failed" ? "Pesan belum bisa dibagikan. Coba lagi atau salin satu per satu."
            : "Pesan ini berisi password. Kirim hanya ke kasir yang bersangkutan, jangan ke grup."}
        </Notice>
      ) : null}
      {password ? (
        <Button title={sharing === "idle" ? "Bagikan ke kasir" : "Lanjut bagikan"} icon="share" variant="outline"
          onPress={() => (sharing === "idle" ? setSharing("confirm") : void share())} testID="btn-password-share" />
      ) : null}
      <Button title="Sudah dicatat" onPress={close} testID="btn-password-noted" />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.md, paddingHorizontal: 12 },
  credential: { flexDirection: "row", flexShrink: 1, alignItems: "center", gap: 4 },
  credentialText: { flexShrink: 1 },
  value: { textAlign: "right" },
  copyButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: radius.md },
  copyButtonPressed: { backgroundColor: colors.surface },
});
