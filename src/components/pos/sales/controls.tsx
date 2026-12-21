import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { AppText, BottomSheet, Chip, Icon, SheetOption } from "@/components/ui";
import { useOutlets } from "@/hooks/use-outlets";
import { RANGE_OPTIONS, type RangeKey } from "@/lib/date-range";
import { useOutletStore } from "@/store/outlet-store";
import { colors, fonts, radius } from "@/theme";

/** Lime "outlet ▾" chip; the choice is the shared outlet filter (same as Beranda). */
export function OutletChip() {
  const selected = useOutletStore((state) => state.selectedOutletId);
  const select = useOutletStore((state) => state.select);
  const { value: outlets } = useOutlets();
  const [open, setOpen] = useState(false);
  const label = outlets?.find((outlet) => outlet.id === selected)?.name ?? "Semua outlet";
  return (
    <>
      <Chip dropdown selected label={label} onPress={() => setOpen(true)} testID="chip-outlet" />
      <BottomSheet visible={open} onClose={() => setOpen(false)} title="Outlet">
        {[{ id: null, name: "Semua outlet" }, ...(outlets ?? [])].map((outlet) => (
          <SheetOption key={outlet.id ?? "all"} label={outlet.name} selected={outlet.id === selected}
            onPress={() => { select(outlet.id); setOpen(false); }} />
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
