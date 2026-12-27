import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, fonts, radius } from "@/theme";

import { AppText } from "./app-text";
import { Button } from "./button";
import { Icon, type IconName } from "./icon";

/** Filter chip (prototype `.chip`). */
export function Chip({ label, selected, onPress, disabled, dropdown, testID }: { label: string; selected?: boolean; onPress: () => void; disabled?: boolean; dropdown?: boolean; testID?: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      testID={testID}
      // Dropdown filter tetap putih; lime hanya untuk chip pilihan.
      style={[styles.chip, dropdown && styles.chipDrop, selected && !dropdown && styles.chipOn, disabled && { opacity: 0.5 }]}
    >
      <AppText style={{ fontFamily: selected || dropdown ? fonts.bold : fonts.semibold, fontSize: 13, flexShrink: 1 }} color={colors.ink}>
        {label}
      </AppText>
      {dropdown ? <Icon name="down" size={14} color={colors.ink} /> : null}
    </Pressable>
  );
}

/** Horizontally scrolling chip row. */
export function ChipRow<T extends string>({
  options,
  value,
  onChange,
  wrap = false,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  wrap?: boolean;
}) {
  const chips = options.map((option) => (
    <Chip key={option.value} label={option.label} selected={option.value === value} onPress={() => onChange(option.value)} />
  ));
  return wrap ? (
    <View style={styles.wrappedChips}>{chips}</View>
  ) : (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ flexGrow: 0, flexShrink: 0 }}>
      {chips}
    </ScrollView>
  );
}

/** Menu / list row with icon avatar (prototype `.mi`, `.li`). */
export function ListItem({
  icon,
  title,
  subtitle,
  right,
  onPress,
  chevron = !!onPress,
  muted,
  testID,
}: {
  icon?: IconName;
  title: string;
  subtitle?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  muted?: boolean;
  testID?: string;
}) {
  const body = (
    <>
      {icon ? (
        <View style={styles.av}>
          <Icon name={icon} size={18} color={colors.tealDark} />
        </View>
      ) : null}
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodyStrong" weight={muted ? "semibold" : "bold"} numberOfLines={2}>
          {title}
        </AppText>
        {typeof subtitle === "string" ? (
          <AppText variant="caption" color={colors.muted} numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : (
          subtitle
        )}
      </View>
      {right}
      {chevron ? <Icon name="chev" size={18} color={colors.muted} /> : null}
    </>
  );
  if (!onPress) return <View style={styles.row}>{body}</View>;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}
    >
      {body}
    </Pressable>
  );
}

/** Label / value line (prototype `.kv`). */
export function InfoRow({ label, value, strong, last }: { label: string; value: ReactNode; strong?: boolean; last?: boolean }) {
  return (
    <View style={[styles.kv, last && { borderBottomWidth: 0 }]}>
      <AppText style={{ fontSize: 13 }} color={colors.muted}>
        {label}
      </AppText>
      {typeof value === "string" ? (
        <AppText selectable style={{ fontSize: 13, fontFamily: strong ? fonts.bold : fonts.semibold, flexShrink: 1, textAlign: "right" }}>
          {value}
        </AppText>
      ) : (
        value
      )}
    </View>
  );
}

/** Bordered card (prototype `.kvs`, `.hc`). */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Small stat tile used in reports and cashier summaries. */
export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="caption" color={colors.muted}>
        {label}
      </AppText>
      <AppText style={{ fontFamily: fonts.extrabold, fontSize: 18, lineHeight: 24 }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
      {hint ? (
        <AppText variant="caption" color={colors.muted}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

/** Quantity stepper (prototype `.qty`). */
export function Stepper({ value, onDec, onInc, incDisabled, label }: { value: number; onDec: () => void; onInc: () => void; incDisabled?: boolean; label: string }) {
  return (
    <View style={styles.qty}>
      <Pressable onPress={onDec} style={styles.qtyBtn} accessibilityRole="button" accessibilityLabel={`Kurangi ${label}`}>
        <View style={styles.qtyDot}><Icon name="minus" size={16} /></View>
      </Pressable>
      <AppText style={{ fontFamily: fonts.bold, minWidth: 22, textAlign: "center" }}>{value}</AppText>
      <Pressable
        onPress={onInc}
        disabled={incDisabled}
        style={[styles.qtyBtn, incDisabled && { opacity: 0.35 }]}
        accessibilityRole="button"
        accessibilityLabel={`Tambah ${label}`}
        accessibilityState={{ disabled: !!incDisabled }}
      >
        <View style={styles.qtyDot}><Icon name="plus" size={16} /></View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrappedChips: { flexDirection: "row", flexWrap: "wrap", gap: 8, flexShrink: 0 },
  chip: { minHeight: 40, maxWidth: "100%", paddingVertical: 6, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderSoft, justifyContent: "center", backgroundColor: colors.white },
  chipDrop: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 6, borderColor: colors.chipBorder },
  chipOn: { backgroundColor: colors.lime, borderColor: colors.lime },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
  av: { width: 38, height: 38, borderRadius: 11, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  kv: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
  card: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 6 },
  stat: { flexGrow: 1, flexBasis: "45%", borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.md, padding: 12, gap: 2 },
  qty: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.pill },
  // Area sentuh 48dp; lingkaran di dalamnya hanya tampilan.
  qtyBtn: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  qtyDot: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
});

/** Footer for paged lists: spinner, error with retry, and "load more". */
export function PagedFooter({
  loading,
  error,
  hasNext,
  onRetry,
  onMore,
}: {
  loading: boolean;
  error: string;
  hasNext: boolean;
  onRetry: () => void;
  onMore: () => void;
}) {
  return (
    <View style={{ gap: 8, paddingVertical: 12 }}>
      {loading ? <ActivityIndicator color={colors.tealDark} /> : null}
      {error ? (
        <>
          <AppText color={colors.danger}>{error}</AppText>
          <Button title="Coba Lagi" variant="outline" size="sm" onPress={onRetry} />
        </>
      ) : null}
      {!loading && !error && hasNext ? <Button title="Muat Lebih Banyak" variant="outline" size="sm" onPress={onMore} /> : null}
    </View>
  );
}
