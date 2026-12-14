import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, fonts, radius } from "@/theme";

import { AppText } from "./app-text";
import { Button } from "./button";
import { Icon, type IconName } from "./icon";

/** "wondr" wordmark + lime "merchant" pill. */
export function Logo({ large }: { large?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }} accessibilityLabel="wondr merchant">
      <AppText weight="extrabold" color={colors.orange} style={{ fontSize: large ? 34 : 22, lineHeight: large ? 42 : 28, letterSpacing: -0.5 }}>
        wondr
      </AppText>
      <View style={{ backgroundColor: colors.lime, borderRadius: 6, paddingHorizontal: large ? 10 : 8, paddingVertical: 2 }}>
        <AppText style={{ fontFamily: fonts.semibold, fontSize: large ? 14 : 11, color: colors.limeInk }}>merchant</AppText>
      </View>
    </View>
  );
}

type Tone = "ok" | "err" | "warn" | "info" | "mut";
const TONE: Record<Tone, { bg: string; fg: string }> = {
  ok: { bg: colors.successBg, fg: colors.success },
  err: { bg: colors.dangerBg, fg: colors.danger },
  warn: { bg: colors.warningBg, fg: colors.warning },
  info: { bg: colors.infoBg, fg: colors.info },
  mut: { bg: "#EEF2F1", fg: colors.muted },
};

export function Badge({ label, tone = "mut" }: { label: string; tone?: Tone }) {
  const t = TONE[tone];
  return (
    <View style={{ backgroundColor: t.bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3, alignSelf: "flex-start" }}>
      <AppText style={{ fontFamily: fonts.bold, fontSize: 12, color: t.fg }}>{label}</AppText>
    </View>
  );
}

/** Red/green/teal info box (prototype `.alertb`, `.okbox`, `.cov`). */
export function Notice({
  tone = "err",
  icon = "alert",
  title,
  children,
  style,
}: {
  tone?: Tone;
  icon?: IconName;
  title?: string;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const t = TONE[tone];
  return (
    <View style={[styles.notice, { backgroundColor: t.bg }, style]} accessibilityRole="alert">
      <Icon name={icon} size={18} color={t.fg} />
      <View style={{ flex: 1, gap: 2 }}>
        {title ? <AppText variant="bodyStrong" color={t.fg}>{title}</AppText> : null}
        {typeof children === "string" ? <AppText variant="small" color={t.fg}>{children}</AppText> : children}
      </View>
    </View>
  );
}

/** Native-looking 20px checkbox with teal accent (prototype `.chk`). */
export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      style={styles.chk}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      hitSlop={6}
    >
      <View style={[styles.box, checked && { backgroundColor: colors.tealDark, borderColor: colors.tealDark }]}>
        {checked ? <Icon name="check" size={14} color={colors.white} strokeWidth={3} /> : null}
      </View>
      <AppText style={{ flex: 1, fontSize: 13, lineHeight: 19 }}>{label}</AppText>
    </Pressable>
  );
}

/**
 * Option card (prototype `.ocard`): optional orange icon + bold title + "Segera Hadir" tag,
 * muted description, chevron on the right when `chevron` is set.
 */
export function OptionCard({
  title,
  titleNode,
  description,
  selected,
  disabled,
  onPress,
  icon,
  tag,
  chevron,
}: {
  title?: string;
  titleNode?: ReactNode;
  description?: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  icon?: IconName;
  tag?: string;
  chevron?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      style={[styles.ocard, selected && styles.ocardSel, disabled && { opacity: 0.55 }]}
    >
      {icon || tag ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {icon ? <Icon name={icon} size={20} color={colors.link} /> : null}
          <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{title}</AppText>
          {tag ? (
            <View style={{ backgroundColor: colors.lime, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 }}>
              <AppText style={{ fontFamily: fonts.bold, fontSize: 10, color: colors.limeInk }}>{tag}</AppText>
            </View>
          ) : null}
        </View>
      ) : (
        titleNode ?? <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{title}</AppText>
      )}
      {description ? (
        <AppText style={{ fontSize: 12.5, lineHeight: 18, paddingRight: chevron ? 28 : 0 }} color={colors.muted}>
          {description}
        </AppText>
      ) : null}
      {chevron ? (
        <View style={styles.chev}>
          <Icon name="chev" size={20} />
        </View>
      ) : null}
    </Pressable>
  );
}

/** 88px rounded icon block (prototype `.hero`, `.hero.warn`). */
export function Hero({ icon, warn }: { icon: IconName; warn?: boolean }) {
  return (
    <View style={[styles.hero, warn && { backgroundColor: colors.warningBg }]}>
      <Icon name={icon} size={36} color={warn ? colors.warning : colors.tealDeep} />
    </View>
  );
}

export function EmptyState({ icon = "list", title, subtitle, action }: { icon?: IconName; title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Icon name={icon} size={28} color={colors.muted} />
      <AppText variant="bodyStrong" center>
        {title}
      </AppText>
      {subtitle ? (
        <AppText variant="small" color={colors.muted} center>
          {subtitle}
        </AppText>
      ) : null}
      {action}
    </View>
  );
}

export function LoadingView({ label = "Memuat…" }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.tealDark} size="large" />
      <AppText variant="small" color={colors.muted}>
        {label}
      </AppText>
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={[styles.center, { paddingHorizontal: 24 }]}>
      <Icon name="alert" size={32} color={colors.danger} />
      <AppText variant="bodyStrong" center>
        {message}
      </AppText>
      {onRetry ? <Button title="Coba lagi" variant="outline" size="sm" onPress={onRetry} style={{ paddingHorizontal: 28 }} /> : null}
    </View>
  );
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: colors.divider }} />;
}

const styles = StyleSheet.create({
  notice: { flexDirection: "row", gap: 10, padding: 12, borderRadius: radius.md, alignItems: "flex-start" },
  chk: { flexDirection: "row", gap: 10, alignItems: "flex-start", minHeight: 32 },
  box: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: "#9FB6B3",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  ocard: {
    gap: 6,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  ocardSel: { borderColor: colors.teal, borderWidth: 2, paddingVertical: 13, paddingHorizontal: 15 },
  chev: { position: "absolute", right: 14, top: 0, bottom: 0, justifyContent: "center" },
  hero: { width: 88, height: 88, borderRadius: 24, backgroundColor: colors.tealSoft, alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", gap: 6, paddingVertical: 28, paddingHorizontal: 12 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
});
