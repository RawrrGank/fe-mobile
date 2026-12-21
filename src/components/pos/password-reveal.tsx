import { setStringAsync } from "expo-clipboard";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText, BottomSheet, Button, Icon, InfoRow, Notice } from "@/components/ui";
import { colors, radius } from "@/theme";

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
  username,
  password,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  username?: string;
  password?: string;
}) {
  return (
    // Not dismissable by tapping outside or Android back: the password is shown only once (T-9).
    <BottomSheet visible={visible} onClose={onClose} title={title} dismissable={false}>
      <Notice tone="warn" icon="lock">Catat dan berikan ke kasir sekarang. Password ini tidak bisa dilihat lagi.</Notice>
      {visible && (
        <View style={styles.box}>
          {username ? <CredentialRow label="Username" value={username} /> : null}
          {password ? <CredentialRow label="Password awal" value={password} isPassword /> : <InfoRow label="Password awal" value="—" last />}
        </View>
      )}
      <AppText variant="caption" color={colors.muted}>Kasir wajib mengganti password ini saat login pertama.</AppText>
      <Button title="Sudah dicatat" onPress={onClose} testID="btn-password-noted" />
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
