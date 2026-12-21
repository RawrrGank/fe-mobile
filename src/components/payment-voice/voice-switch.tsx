import { StyleSheet, Switch, View } from "react-native";

import { AppText } from "@/components/ui";
import { colors } from "@/theme";

/** Flat switch row (Part 7B): title, note, switch; `indent` marks a setting that depends on the row above. */
export function VoiceSwitch({ title, subtitle, value, onChange, disabled, indent, testID }: {
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  indent?: boolean;
  testID?: string;
}) {
  return (
    <View style={[styles.row, indent && styles.indent]}>
      <View style={styles.text}>
        <AppText variant="bodyStrong" color={disabled ? colors.disabledText : colors.ink}>{title}</AppText>
        <AppText variant="caption" color={colors.muted}>{subtitle}</AppText>
      </View>
      <Switch
        accessibilityLabel={title}
        accessibilityHint={disabled ? subtitle : undefined}
        value={value && !disabled}
        onValueChange={onChange}
        disabled={disabled}
        testID={testID}
        trackColor={{ true: colors.tealDark, false: disabled ? colors.borderSoft : colors.borderStrong }}
        thumbColor={colors.white}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.divider },
  indent: { paddingLeft: 20 },
  text: { flex: 1, gap: 2 },
});
