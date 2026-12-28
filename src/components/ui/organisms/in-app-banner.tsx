import { useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Pressable, StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { hideBanner, useInAppBanner, type BannerTone, type InAppBanner } from "@/store/in-app-banner-store";
import { colors, fonts, radius, shadow } from "@/theme";

import { AppText } from "../molecules/app-text";
import { Icon } from "../molecules/icon";

// Semua notifikasi memakai kartu yang sama; warnanya membedakan jenis. Lime khusus pembayaran masuk.
const BACKGROUND: Record<BannerTone, string> = {
  success: colors.teal,
  warning: colors.orange,
  info: colors.tealSoft,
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

  const label = [eyebrow, title, message, extra].filter(Boolean).join(". ");

  return (
    <GestureDetector gesture={swipe}>
    <Animated.View
      style={[styles.card, { backgroundColor: payment ? colors.lime : BACKGROUND[tone] }, { opacity, transform: [{ translateY }] }]}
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
        <View style={styles.text}>
          {eyebrow ? <AppText style={styles.message} numberOfLines={1}>{eyebrow}</AppText> : null}
          <AppText style={[styles.title, payment && styles.paymentTitle]} numberOfLines={2}>{title}</AppText>
          {message ? <AppText style={styles.message} numberOfLines={payment ? 1 : 2}>{message}</AppText> : null}
          {extra ? <AppText style={[styles.message, styles.extra]} numberOfLines={1}>{extra}</AppText> : null}
        </View>
      </Pressable>
      <Pressable style={styles.close} onPress={dismiss} hitSlop={4} accessibilityRole="button" accessibilityLabel="Tutup notifikasi" testID="btn-banner-close">
        <Icon name="x" size={18} color={colors.ink} strokeWidth={2.2} />
      </Pressable>
      <View style={styles.handle} pointerEvents="none" />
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
    paddingLeft: 16,
    paddingRight: 4,
    paddingTop: 12,
    paddingBottom: 14,
    borderRadius: radius.lg,
    ...shadow.floating,
  },
  body: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  text: { flex: 1, gap: 1 },
  title: { color: colors.ink, fontFamily: fonts.extrabold, fontSize: 17, lineHeight: 23 },
  message: { color: colors.ink, fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  extra: { fontFamily: fonts.bold },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  paymentTitle: { fontSize: 22, lineHeight: 28 },
  handle: { position: "absolute", bottom: 5, left: "50%", marginLeft: -16, width: 32, height: 4, borderRadius: 2, backgroundColor: "rgba(18,48,45,0.25)" },
});
