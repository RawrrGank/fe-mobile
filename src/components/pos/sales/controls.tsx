import { useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { AppText, BottomSheet, Button, Chip, EmptyState, Icon, SheetOption, type IconName } from "@/components/ui";
import { useOutletFilter } from "@/hooks/use-outlet-filter";
import { colors, fonts, radius } from "@/theme";

/**
 * "Outlet ▾" chip; the choice is the shared outlet filter (same as Beranda). Lime by default;
 * `outline` gives the Laporan look (white, thin border, store icon), `prefix` adds "Outlet:".
 */
export function OutletChip({ outline, prefix }: { outline?: boolean; prefix?: boolean } = {}) {
  const { outletId, selectOutlet, outlets, outletName, error, retry } = useOutletFilter();
  const [open, setOpen] = useState(false);
  const choose = (id: string | null) => {
    selectOutlet(id);
    setOpen(false);
  };
  return (
    <>
      {outline ? (
        <OutlineChip icon="store" prefix={prefix ? "Outlet:" : undefined} value={outletName} onPress={() => setOpen(true)} testID="chip-outlet" />
      ) : (
        <Chip dropdown selected label={outletName} onPress={() => setOpen(true)} testID="chip-outlet" />
      )}
      <BottomSheet visible={open} onClose={() => setOpen(false)} title="Outlet">
        <SheetOption label="Semua outlet" selected={!outletId} onPress={() => choose(null)} />
        {error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} />
          : !outlets ? <ActivityIndicator accessibilityLabel="Memuat outlet" /> : null}
        {outlets?.map((outlet) => (
          <SheetOption key={outlet.id} label={`${outlet.name}${outlet.status === "INACTIVE" ? " (Nonaktif)" : ""}`}
            selected={outlet.id === outletId} onPress={() => choose(outlet.id)} />
        ))}
      </BottomSheet>
    </>
  );
}

/** White pill with a thin border: teal icon, optional muted prefix ("Periode:"), bold value, chevron. */
export function OutlineChip({ icon, prefix, value, onPress, testID }: {
  icon: IconName;
  prefix?: string;
  value: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${prefix ?? ""} ${value}, ubah`.trim()}
      style={({ pressed }) => [styles.outline, pressed && { backgroundColor: colors.surface }]} testID={testID}>
      <Icon name={icon} size={18} color={colors.tealDark} />
      {prefix ? <AppText style={{ fontFamily: fonts.medium, fontSize: 13 }} color={colors.muted}>{prefix}</AppText> : null}
      <AppText style={{ fontFamily: fonts.bold, fontSize: 13, flexShrink: 1 }} numberOfLines={1}>{value}</AppText>
      <Icon name="down" size={16} color={colors.muted} />
    </Pressable>
  );
}

/** "Filter · N" button; lime once a filter is active. */
export function FilterButton({ count, onPress }: { count: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={count ? `Filter, ${count} aktif` : "Filter"}
      style={[styles.filter, count > 0 && styles.filterOn]} testID="btn-order-filter">
      <Icon name="list" size={16} color={colors.ink} />
      <AppText style={{ fontFamily: count ? fonts.bold : fonts.semibold, fontSize: 13 }}>{count ? `Filter · ${count}` : "Filter"}</AppText>
    </Pressable>
  );
}

/** One control row that scrolls sideways at large text sizes. */
export function ControlRow({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} style={{ flexGrow: 0 }}>
      {children}
    </ScrollView>
  );
}

/** Removable chips for active filters, plus Reset. */
export function ActiveChips({ chips, onReset }: { chips: { key: string; label: string; remove: () => void }[]; onReset: () => void }) {
  if (!chips.length) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} style={{ flexGrow: 0 }}>
      {chips.map((chip) => (
        <Pressable key={chip.key} onPress={chip.remove} style={styles.active} accessibilityRole="button" accessibilityLabel={`Hapus filter ${chip.label}`}>
          <AppText style={{ fontFamily: fonts.semibold, fontSize: 12 }}>{chip.label}</AppText>
          <Icon name="x" size={14} color={colors.ink} />
        </Pressable>
      ))}
      <Pressable onPress={onReset} style={styles.reset} accessibilityRole="button" testID="btn-filter-reset">
        <AppText style={{ fontFamily: fonts.bold, fontSize: 12 }} color={colors.tealDeep}>Reset</AppText>
      </Pressable>
    </ScrollView>
  );
}

/** Grey 8px band between report sections; bleeds over the 16px screen padding. */
export function SectionBand() {
  return <View style={styles.band} />;
}

const styles = StyleSheet.create({
  row: { gap: 8, alignItems: "center" },
  filter: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderSoft, backgroundColor: colors.white },
  outline: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, maxWidth: 280 },
  filterOn: { backgroundColor: colors.lime, borderColor: colors.lime },
  active: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 32, paddingHorizontal: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderSoft },
  reset: { minHeight: 32, paddingHorizontal: 6, justifyContent: "center" },
  band: { height: 8, marginHorizontal: -16, marginTop: 20, backgroundColor: colors.surface },
});
