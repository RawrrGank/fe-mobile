import { useEffect } from "react";
import { Animated, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, fonts, radius } from "@/theme";

import { AppText } from "./app-text";

type Option<T extends string> = { value: T; label: string; testID?: string };

/** Posisi pil yang disimpan parent, supaya tetap meluncur walau Segmented dipasang ulang. */
export type SegmentedSlide = { position: Animated.Value; width: number; setWidth: (width: number) => void };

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
  slide,
}: {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
  style?: StyleProp<ViewStyle>;
  slide?: SegmentedSlide;
}) {
  const index = options.findIndex((option) => option.value === value);
  const position = slide?.position;
  const item = slide ? slide.width / options.length : 0;

  useEffect(() => {
    if (!position) return;
    const animation = Animated.timing(position, { toValue: index, duration: 220, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [position, index]);

  return (
    <View style={[styles.seg, style]} accessibilityRole="tablist" accessibilityLabel={label}>
      <View style={styles.row} onLayout={slide ? (event) => slide.setWidth(event.nativeEvent.layout.width) : undefined}>
        {item > 0 && position ? (
          <Animated.View style={[styles.pill, { width: item, transform: [{ translateX: Animated.multiply(position, item) }] }]} />
        ) : null}
        {options.map((option) => {
          const on = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              style={[styles.btn, on && !item && styles.on]}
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
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row" },
  pill: { position: "absolute", top: 0, bottom: 0, left: 0, borderRadius: radius.pill, backgroundColor: colors.lime },
  seg: { padding: 4, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderSoft },
  btn: { flex: 1, minHeight: 38, paddingHorizontal: 6, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  on: { backgroundColor: colors.lime },
});
