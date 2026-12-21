import { setStringAsync } from "expo-clipboard";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { AppText, FlatRow, Icon } from "@/components/ui";
import { showBanner } from "@/store/in-app-banner-store";
import { colors, fonts } from "@/theme";

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");

/** Profile head (Part 7A): teal initials avatar, name, role line, one sub line. */
export function ProfileHead({ name, role, sub }: { name: string; role: string; sub?: string }) {
  return (
    <View style={styles.head}>
      <View style={styles.avatar}>
        <AppText style={{ fontFamily: fonts.extrabold, fontSize: 18 }}>{initials(name)}</AppText>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText style={{ fontFamily: fonts.extrabold, fontSize: 18, lineHeight: 24 }}>{name}</AppText>
        <AppText variant="caption" color={colors.muted}>{role}</AppText>
        {sub ? <AppText variant="caption" color={colors.muted} numberOfLines={1}>{sub}</AppText> : null}
      </View>
    </View>
  );
}

/** Thin grey band between sections; bleeds over the 16px screen padding. */
export function Band() {
  return <View style={styles.band} />;
}

/** Menu section: optional band above, optional title, then flat rows. */
export function MenuSection({ title, band = true, children }: { title?: string; band?: boolean; children: ReactNode }) {
  return (
    <View>
      {band ? <Band /> : null}
      {title ? <AppText style={styles.title} color={colors.muted}>{title}</AppText> : null}
      {children}
    </View>
  );
}

/** Row whose value can be copied, e.g. Kode merchant or MID. */
export function CopyRow({ label, value, testID }: { label: string; value: string; testID?: string }) {
  const copy = async () => {
    try {
      await setStringAsync(value);
      showBanner({ title: `${label} disalin`, message: value, tone: "info", duration: 2500 });
    } catch {
      showBanner({ title: `${label} gagal disalin`, tone: "warning", duration: 2500 });
    }
  };
  return (
    <FlatRow
      title={label}
      subtitle={value}
      right={<Icon name="copy" size={18} color={colors.tealDeep} />}
      onPress={() => void copy()}
      testID={testID}
    />
  );
}

/** Warning row shown only when the merchant is not active (Aktif needs no badge). */
export function SuspendedRow() {
  return (
    <View style={styles.warn} accessibilityRole="alert">
      <View style={styles.warnDot} />
      <AppText variant="small" style={{ flex: 1 }}>
        <AppText variant="small" style={{ fontFamily: fonts.bold }}>Merchant ditangguhkan. </AppText>
        Transaksi baru tidak bisa dibuat. Hubungi Merchant Care untuk info lebih lanjut.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 14, paddingTop: 4 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.teal, alignItems: "center", justifyContent: "center" },
  band: { height: 8, marginHorizontal: -16, marginTop: 4, backgroundColor: colors.surface },
  title: { fontFamily: fonts.extrabold, fontSize: 13, paddingTop: 14, paddingBottom: 2 },
  warn: { flexDirection: "row", gap: 10, alignItems: "flex-start", paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.divider },
  warnDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4, backgroundColor: colors.danger },
});
