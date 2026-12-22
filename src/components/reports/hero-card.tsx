import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { colors, fonts } from "@/theme";

/** Teal headline figure over a dark strip with two supporting figures. */
export function HeroCard({ label, value, note, stats }: {
  label: string;
  value: string;
  note?: string;
  stats: [{ label: string; value: string }, { label: string; value: string }];
}) {
  return (
    <View style={styles.card}>
      <View style={styles.top} accessible accessibilityLabel={`${label} ${value}${note ? `. ${note}` : ""}`}>
        <AppText variant="small" weight="semibold">{label}</AppText>
        <AppText style={styles.value} adjustsFontSizeToFit numberOfLines={1}>{value}</AppText>
        {note ? <AppText variant="small">{note}</AppText> : null}
      </View>
      <View style={styles.stats}>
        {stats.map((stat) => (
          <View key={stat.label} style={{ flex: 1 }} accessible accessibilityLabel={`${stat.label} ${stat.value}`}>
            <AppText variant="caption" color={colors.statOnDark}>{stat.label}</AppText>
            <AppText style={styles.stat} color={colors.white}>{stat.value}</AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, overflow: "hidden", backgroundColor: colors.dark },
  top: { backgroundColor: colors.teal, borderBottomLeftRadius: 18, borderBottomRightRadius: 18, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 18, gap: 2 },
  value: { fontFamily: fonts.extrabold, fontSize: 34, lineHeight: 42, letterSpacing: -0.8, color: colors.ink },
  stats: { flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingTop: 13, paddingBottom: 15 },
  stat: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24 },
});
