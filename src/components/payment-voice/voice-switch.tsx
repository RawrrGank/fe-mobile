import { StyleSheet, Switch, View } from "react-native";

import { AppText } from "@/components/ui";
import { colors } from "@/theme";

export function VoiceSwitch({ title, subtitle, value, onChange, disabled }: {
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" color={colors.muted}>{subtitle}</AppText>
      </View>
      <Switch accessibilityLabel={title} value={value} onValueChange={onChange} disabled={disabled}
        trackColor={{ true: colors.teal }} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  text: { flex: 1, gap: 4 },
});
