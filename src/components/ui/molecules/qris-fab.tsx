import { Pressable, StyleSheet } from "react-native";

import { colors, fonts, radius, shadow } from "@/theme";

import { AppText } from "../atoms/app-text";
import { Icon } from "../atoms/icon";

export function QrisFab({ label, onPress, testID }: {
  label: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable style={styles.button} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} testID={testID}>
      <Icon name="qr" size={20} color={colors.white} />
      <AppText style={styles.label}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: "absolute",
    alignSelf: "center",
    bottom: 30,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 52,
    paddingHorizontal: 28,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.dark,
    ...shadow.floating,
  },
  label: { color: colors.white, fontFamily: fonts.bold, fontSize: 16 },
});
