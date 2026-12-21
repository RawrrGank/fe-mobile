import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, fonts, radius } from "@/theme";

import { AppText } from "../atoms/app-text";

type Option<T extends string> = { value: T; label: string; testID?: string };

/**
 * Segmen pil (template-ui): padding 4, garis borderSoft, segmen aktif lime dengan teks ink.
 * Tinggi mengikuti ukuran huruf sehingga label tidak terpotong pada 1,5×.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  style,
}: {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.seg, style]} accessibilityRole="tablist" accessibilityLabel={label}>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.btn, on && styles.on]}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            testID={option.testID}
          >
            <AppText numberOfLines={1} style={{ fontFamily: on ? fonts.bold : fonts.regular, fontSize: 14 }} color={on ? colors.ink : colors.muted}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: "row", padding: 4, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderSoft },
  btn: { flex: 1, minHeight: 38, paddingHorizontal: 6, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  on: { backgroundColor: colors.lime },
});
