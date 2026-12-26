import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { TOTAL_STEPS } from "@/lib/routing";
import { colors, fonts } from "@/theme";

import { AppText } from "../molecules/app-text";
import { Icon } from "../molecules/icon";

type Props = {
  children: ReactNode;
  /** sticky area at the bottom (main button) */
  footer?: ReactNode;
  /** thin line above the footer (Kasir screens) */
  footerBorder?: boolean;
  /** show back arrow; pass a function to override the default router.back() */
  back?: boolean | (() => void);
  /** onboarding step 1..10 → "Langkah x dari 10" + progress bar */
  step?: number;
  /** total for `step`; defaults to the onboarding's 10 */
  totalSteps?: number;
  title?: string;
  headerRight?: ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: StyleProp<ViewStyle>;
  /** warna latar seluruh layar (header, isi, footer); default putih */
  background?: string;
  /** warna khusus header sampai tepi atas layar (mis. band tosca); isi tetap memakai `background` */
  headerBackground?: string;
};

/**
 * Base layout for every screen: safe area + optional header + scroll body + sticky footer.
 * Keyboard-aware so the footer button stays visible while typing. Android is edge-to-edge and no
 * longer resizes the window for the keyboard, so padding applies on both platforms.
 */
export function Screen({
  children,
  footer,
  footerBorder,
  back,
  step,
  totalSteps = TOTAL_STEPS,
  title,
  headerRight,
  scroll = true,
  refreshing,
  onRefresh,
  contentStyle,
  background,
  headerBackground,
}: Props) {
  const insets = useSafeAreaInsets();
  const showHeader = !!back || !!step || !!title || !!headerRight;
  const onBack = typeof back === "function" ? back : () => (router.canGoBack() ? router.back() : undefined);

  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.content, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.tealDark} /> : undefined}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, { flex: 1 }, contentStyle]}>{children}</View>
  );

  return (
    <SafeAreaView style={[styles.safe, background ? { backgroundColor: background } : null]} edges={headerBackground ? ["bottom"] : ["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        {showHeader ? (
          <View style={headerBackground ? { backgroundColor: headerBackground, paddingTop: insets.top } : background ? { backgroundColor: background } : undefined}>
            <View style={styles.header}>
              {back ? (
                <Pressable onPress={onBack} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Kembali" hitSlop={6}>
                  <Icon name="back" size={22} />
                </Pressable>
              ) : (
                <View style={styles.iconBtn} />
              )}
              <AppText
                variant={title ? "title" : "caption"}
                weight={title ? undefined : "semibold"}
                color={title ? colors.ink : colors.muted}
                style={{ flex: 1, textAlign: title ? "center" : "right" }}
              >
                {title ?? (step ? `Langkah ${step} dari ${totalSteps}` : "")}
              </AppText>
              {headerRight ?? (title ? <View style={styles.iconBtn} /> : <View style={{ width: 8 }} />)}
            </View>
            {step ? (
              <View style={styles.bar} accessibilityElementsHidden>
                <View style={[styles.barFill, { width: `${(step / totalSteps) * 100}%` }]} />
              </View>
            ) : null}
          </View>
        ) : null}
        {body}
        {footer ? <View style={[styles.footer, footerBorder && styles.footerBorder, background ? { backgroundColor: background } : null]}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Big page title + optional subtitle (prototype `.oh1` / `.osub`). */
export function ScreenTitle({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <AppText accessibilityRole="header" style={{ fontFamily: fonts.extrabold, fontSize: 21, lineHeight: 26, letterSpacing: -0.2 }}>
        {title}
      </AppText>
      {subtitle ? (
        typeof subtitle === "string" ? (
          <AppText style={{ fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18 }} color={colors.muted}>
            {subtitle}
          </AppText>
        ) : (
          subtitle
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  header: { height: 52, flexDirection: "row", alignItems: "center", paddingLeft: 6, paddingRight: 12 },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  bar: { height: 4, backgroundColor: colors.divider, marginHorizontal: 16, borderRadius: 2 },
  barFill: { height: "100%", backgroundColor: colors.teal, borderRadius: 2 },
  content: { padding: 16, gap: 14, flexGrow: 1 },
  footerBorder: { borderTopWidth: 1, borderTopColor: colors.divider },
  // prototype `.mf.of`: no top border on onboarding/login footers
  footer: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, gap: 8, backgroundColor: colors.white },
});
