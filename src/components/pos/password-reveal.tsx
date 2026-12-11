import { StyleSheet, View } from "react-native";

import { AppText, BottomSheet, Button, InfoRow, Notice } from "@/components/ui";
import { colors, fonts, radius } from "@/theme";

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
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      <Notice tone="warn" icon="lock">Catat dan berikan ke kasir sekarang. Password ini tidak bisa dilihat lagi.</Notice>
      <View style={styles.box}>
        {username ? <InfoRow label="Username" value={username} /> : null}
        <InfoRow label="Password awal" value={<AppText selectable style={styles.pass}>{password ?? "—"}</AppText>} last />
      </View>
      <AppText variant="caption" color={colors.muted}>Kasir wajib mengganti password ini saat login pertama.</AppText>
      <Button title="Selesai" onPress={onClose} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.md, paddingHorizontal: 12 },
  pass: { fontFamily: fonts.extrabold, fontSize: 16, letterSpacing: 0.5 },
});
