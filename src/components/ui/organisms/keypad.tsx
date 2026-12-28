import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { colors, fonts } from "@/theme";

import { AppText } from "../molecules/app-text";
import { Icon } from "../molecules/icon";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "del"] as const;
export type KeypadKey = (typeof KEYS)[number];

/**
 * Keypad 3×4 selebar layar (template-ui): tanpa garis dan tanpa latar, tinggi 68,
 * sorotan abu-abu saat ditekan. `corner` mengganti tombol 000 (mis. untuk PIN); `null` mengosongkannya.
 */
export function Keypad({ onKey, disabled, compact, corner }: { onKey: (key: KeypadKey) => void; disabled?: boolean; compact?: boolean; corner?: ReactNode }) {
  return (
    <View style={styles.pad}>
      {KEYS.map((key) => key === "000" && corner !== undefined ? <View key={key} style={[styles.key, compact && styles.compact]}>{corner}</View> : (
        <Pressable
          key={key}
          disabled={disabled}
          onPress={() => onKey(key)}
          accessibilityRole="button"
          accessibilityLabel={key === "del" ? "Hapus angka" : key}
          style={({ pressed }) => [styles.key, compact && styles.compact, pressed && { backgroundColor: colors.surface }]}
          testID={`key-${key}`}
        >
          {key === "del" ? <Icon name="del" size={24} /> : <AppText style={{ fontFamily: fonts.bold, fontSize: 24, lineHeight: 30 }}>{key}</AppText>}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { flexDirection: "row", flexWrap: "wrap" },
  key: { width: "33.333%", height: 68, alignItems: "center", justifyContent: "center", borderRadius: 34 },
  compact: { height: 56 },
});
