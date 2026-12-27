import { useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Pressable, StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { hideBanner, useInAppBanner, type BannerTone, type InAppBanner } from "@/store/in-app-banner-store";
import { colors, fonts, radius, shadow } from "@/theme";

import { AppText } from "../molecules/app-text";
import { Icon } from "../molecules/icon";

// Snackbar from the design: tinted card with a 1px border and a round mark (✓ ! i).
const TONE: Record<BannerTone, { mark: string; bg: string; border: string; fg: string }> = {
  success: { mark: "✓", bg: colors.successBg, border: colors.successBorder, fg: colors.success },
  warning: { mark: "!", bg: colors.dangerBg, border: colors.dangerBorderSoft, fg: colors.danger },
  info: { mark: "i", bg: colors.infoBg, border: colors.teal, fg: colors.ink },
};
const HIDDEN = -160;
const DEFAULT_DURATION = 5_000;

/**
 * Floating in-app banner: slides down below the top safe area over the current screen
 * without shifting content. Mount once at the root; trigger it with `showBanner()`.
 */
export function InAppBannerHost() {
  const banner = useInAppBanner((state) => state.current);
  const insets = useSafeAreaInsets();
  if (!banner) return null;
  return (
    <View pointerEvents="box-none" style={[styles.host, { top: insets.top + 8 }]}>
      <BannerCard key={banner.id} banner={banner} />
    </View>
  );
}

function BannerCard({ banner }: { banner: InAppBanner }) {
  const { id, title, message, tone = "success", onPress, duration = DEFAULT_DURATION, variant = "default", eyebrow, extra } = banner;
  const payment = variant === "payment";
  const [translateY] = useState(() => new Animated.Value(HIDDEN));
  const [opacity] = useState(() => new Animated.Value(0));
  const reduceMotion = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const closing = useRef(false);

  const dismiss = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    clearTimeout(timer.current);
    Animated.parallel([
      Animated.timing(translateY, { toValue: reduceMotion.current ? 0 : HIDDEN, duration: 200, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(() => hideBanner(id));
  }, [id, opacity, translateY]);

  const pause = useCallback(() => clearTimeout(timer.current), []);

  const schedule = useCallback(() => {
    clearTimeout(timer.current);
    if (!closing.current) timer.current = setTimeout(dismiss, duration);
  }, [dismiss, duration]);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((reduce) => {
      if (!active) return;
      reduceMotion.current = reduce;
      if (reduce) translateY.setValue(0);
      else Animated.spring(translateY, { toValue: 0, damping: 18, stiffness: 180, useNativeDriver: true }).start();
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
      AccessibilityInfo.announceForAccessibility([eyebrow, title, message, extra].filter(Boolean).join(". "));
      schedule();
    });
    return () => {
      active = false;
      clearTimeout(timer.current);
    };
  }, [eyebrow, extra, message, opacity, schedule, title, translateY]);

  const settle = useCallback(() => {
    Animated.spring(translateY, { toValue: 0, damping: 18, stiffness: 180, useNativeDriver: true }).start();
    schedule();
  }, [schedule, translateY]);

  // Geser ke atas untuk menutup. Pan hanya aktif untuk gerak vertikal ke atas, jadi ketukan tombol di dalam banner tetap jalan.
  const swipe = usePanGesture({
    testID: "banner-swipe",
    runOnJS: true,
    activeOffsetY: -8,
    failOffsetX: [-24, 24],
    onBegin: pause,
    onUpdate: (event) => translateY.setValue(Math.min(0, event.translationY)),
    onDeactivate: (event) => (event.translationY < -30 ? dismiss() : settle()),
    onFinalize: () => { if (!closing.current) schedule(); },
  });

  const t = TONE[tone];
  const label = [eyebrow, title, message, extra].filter(Boolean).join(". ");
  // Notifikasi pembayaran: kartu lime wondr tanpa ikon, teks ink.
  const color = { color: payment ? colors.ink : t.fg };

  return (
    <GestureDetector gesture={swipe}>
    <Animated.View
      style={[styles.card, { backgroundColor: t.bg, borderColor: t.border }, payment && styles.paymentCard, { opacity, transform: [{ translateY }] }]}
      accessibilityLiveRegion="polite"
      testID="in-app-banner"
    >
      <Pressable
        style={styles.body}
        disabled={!onPress}
        onPressIn={pause}
        onPressOut={schedule}
        onPress={() => {
          dismiss();
          onPress?.();
        }}
        accessibilityRole={onPress ? "button" : "text"}
        accessibilityLabel={label}
        accessibilityHint={onPress ? "Buka detail" : undefined}
      >
        {payment ? null : (
          <View style={[styles.icon, { backgroundColor: t.fg }]}>
            <AppText style={styles.mark}>{t.mark}</AppText>
          </View>
        )}
        <View style={styles.text}>
          {eyebrow ? <AppText style={[styles.message, color]} numberOfLines={1}>{eyebrow}</AppText> : null}
          <AppText style={[styles.title, color, payment && styles.paymentTitle]} numberOfLines={2}>{title}</AppText>
          {message ? <AppText style={[styles.message, color]} numberOfLines={1}>{message}</AppText> : null}
          {extra ? <AppText style={[styles.message, styles.extra, color]} numberOfLines={1}>{extra}</AppText> : null}
        </View>
      </Pressable>
      <Pressable style={styles.close} onPress={dismiss} hitSlop={4} accessibilityRole="button" accessibilityLabel="Tutup notifikasi" testID="btn-banner-close">
        <Icon name="x" size={payment ? 18 : 16} color={color.color} strokeWidth={2.2} />
      </Pressable>
      {payment ? <View style={styles.handle} pointerEvents="none" /> : null}
    </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  host: { position: "absolute", left: 0, right: 0, alignItems: "center", paddingHorizontal: 12, zIndex: 1000, elevation: 1000 },
  card: {
    width: "100%",
    maxWidth: 480,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 12,
    paddingRight: 2,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    ...shadow.snackbar,
  },
  body: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  icon: { width: 24, height: 24, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  mark: { color: colors.white, fontFamily: fonts.extrabold, fontSize: 13, lineHeight: 18 },
  text: { flex: 1, gap: 1 },
  title: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  message: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  extra: { fontFamily: fonts.bold },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  paymentCard: {
    paddingLeft: 16,
    paddingRight: 4,
    paddingTop: 12,
    paddingBottom: 14,
    borderRadius: radius.lg,
    borderWidth: 0,
    backgroundColor: colors.lime,
    ...shadow.floating,
  },
  paymentTitle: { fontFamily: fonts.extrabold, fontSize: 22, lineHeight: 28 },
  handle: { position: "absolute", bottom: 5, left: "50%", marginLeft: -16, width: 32, height: 4, borderRadius: 2, backgroundColor: "rgba(18,48,45,0.25)" },
});
