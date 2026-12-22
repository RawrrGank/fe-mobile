import { useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { AppText, BottomSheet, Button, Chip, EmptyState, Icon, SheetOption } from "@/components/ui";
import { useOutletFilter } from "@/hooks/use-outlet-filter";
import { RANGE_OPTIONS, type RangeKey } from "@/lib/date-range";
import { colors, fonts, radius } from "@/theme";

/** Lime "outlet ▾" chip; the choice is the shared outlet filter (same as Beranda). */
export function OutletChip() {
  const { outletId, selectOutlet, outlets, outletName, error, retry } = useOutletFilter();
  const [open, setOpen] = useState(false);
  const choose = (id: string | null) => {
    selectOutlet(id);
    setOpen(false);
  };
  return (
    <>
      <Chip dropdown selected label={outletName} onPress={() => setOpen(true)} testID="chip-outlet" />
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

/** Lime "rentang ▾" chip with the preset ranges. */
export function RangeChip({ value, onChange }: { value: RangeKey; onChange: (value: RangeKey) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Chip dropdown selected label={RANGE_OPTIONS.find((option) => option.value === value)?.label ?? "Hari ini"}
        onPress={() => setOpen(true)} testID="chip-range" />
      <BottomSheet visible={open} onClose={() => setOpen(false)} title="Rentang tanggal">
        {RANGE_OPTIONS.map((option) => (
          <SheetOption key={option.value} label={option.label} selected={option.value === value}
            onPress={() => { onChange(option.value); setOpen(false); }} />
        ))}
      </BottomSheet>
    </>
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
  filterOn: { backgroundColor: colors.lime, borderColor: colors.lime },
  active: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 32, paddingHorizontal: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderSoft },
  reset: { minHeight: 32, paddingHorizontal: 6, justifyContent: "center" },
  band: { height: 8, marginHorizontal: -16, marginTop: 20, backgroundColor: colors.surface },
});
