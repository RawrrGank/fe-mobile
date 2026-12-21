import { useCallback, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { AppText, Button, Logo } from "@/components/ui";
import { colors, fonts, radius } from "@/theme";

import { AnalyticsScene, OutletScene, QrisScene, RATIO, StockScene } from "./scenes";

/** Copy follows PRD v2.2; see docs/ux-redesign/part-9-perkenalan-aplikasi.md. */
const SLIDES = [
  {
    title: "Terima pembayaran QRIS dengan mudah",
    body: "Tempel QRIS statis di tiap outlet, atau buat QR dengan nominal khusus untuk langsung di-scan pelanggan.",
    Scene: QrisScene,
  },
  {
    title: "Kasir dengan stok otomatis",
    body: "Stok berkurang sendiri setiap transaksi lunas, tunai maupun QRIS. Dapat peringatan saat stok menipis.",
    Scene: StockScene,
  },
  {
    title: "Kelola banyak outlet",
    body: "Atur QRIS, kasir, dan rekening pencairan per outlet. Dana dicairkan otomatis per outlet.",
    Scene: OutletScene,
  },
  {
    title: "Pantau performa bisnismu",
    body: "Lihat uang masuk, jam ramai, dan laporan penjualan per outlet. Dapat notifikasi setiap pembayaran masuk.",
    Scene: AnalyticsScene,
  },
] as const;

const SLIDE_MS = 5000;
const TICK_MS = 100;
const PAD = 24;

type Props = { onRegister: () => void; onLogin: () => void };

/** Welcome slides shown before Masuk on the first launch (Part 9, Arah A). */
export function WelcomeSlides({ onRegister, onLogin }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scroller = useRef<ScrollViewInstance>(null);
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => sub.remove();
  }, []);

  const goTo = useCallback((next: number) => {
    const target = Math.max(0, Math.min(SLIDES.length - 1, next));
    setIndex(target);
    setProgress(0);
    scroller.current?.scrollTo({ x: target * width, animated: !reduceMotion });
  }, [width, reduceMotion]);

  const auto = !paused && !holding && !reduceMotion;
  const last = index === SLIDES.length - 1;

  useEffect(() => {
    if (!auto || (last && progress >= 1)) return;
    const t = setTimeout(() => {
      const next = progress + TICK_MS / SLIDE_MS;
      if (next >= 1 && !last) goTo(index + 1);
      else setProgress(Math.min(1, next));
    }, TICK_MS);
    return () => clearTimeout(t);
  }, [auto, progress, index, last, goTo]);

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const page = Math.round(e.nativeEvent.contentOffset.x / width);
    if (page !== index) {
      setIndex(page);
      setProgress(0);
    }
  };

  const cardWidth = width - PAD * 2;
  // Short phones and large text shrink the scene so the title, copy, and buttons stay visible.
  const sceneWidth = Math.min(cardWidth - 32, 300, Math.max(160, (height - 470) / RATIO));
  const slide = SLIDES[index];

  return (
    <View style={[styles.root, { paddingTop: insets.top + 12, paddingBottom: Math.max(insets.bottom, 16) }]}>
      <View style={[styles.header, { paddingHorizontal: PAD }]}>
        <Logo width={132} />
        {!reduceMotion ? (
          <Pressable
            onPress={() => setPaused((p) => !p)}
            hitSlop={8}
            style={styles.pause}
            accessibilityRole="button"
            accessibilityLabel={paused ? "Lanjutkan slide otomatis" : "Jeda slide otomatis"}
          >
            <Svg width={18} height={18} viewBox="0 0 24 24" fill={colors.ink}>
              <Path d={paused ? "M8 5v14l11-7z" : "M7 5h4v14H7zM13 5h4v14h-4z"} />
            </Svg>
          </Pressable>
        ) : null}
      </View>

      <View style={[styles.segments, { paddingHorizontal: PAD }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {SLIDES.map((s, n) => (
          <View key={s.title} style={styles.track}>
            <View style={[styles.fill, { width: `${n < index ? 100 : n === index ? (reduceMotion ? 100 : progress * 100) : 0}%` }]} />
          </View>
        ))}
      </View>

      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        onTouchStart={() => setHolding(true)}
        onTouchEnd={() => setHolding(false)}
        onTouchCancel={() => setHolding(false)}
        style={{ flex: 1 }}
        accessible={false}
      >
        {SLIDES.map(({ title, body, Scene }, n) => (
          <View key={title} style={{ width, paddingHorizontal: PAD }} importantForAccessibility={n === index ? "auto" : "no-hide-descendants"} accessibilityElementsHidden={n !== index}>
            <AppText accessibilityRole="header" style={styles.title}>{title}</AppText>
            <AppText style={styles.body} color={colors.muted}>{body}</AppText>
            <View style={styles.sceneArea}>
              <View style={[styles.sceneCard, { width: cardWidth }]}>
                <Scene width={sceneWidth} />
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      <AppText style={styles.srOnly} accessibilityLiveRegion="polite">{`Slide ${index + 1} dari ${SLIDES.length}: ${slide.title}`}</AppText>

      <View style={{ paddingHorizontal: PAD, gap: 10 }}>
        {reduceMotion || paused ? (
          <View style={styles.stepRow}>
            <Button title="Sebelumnya" variant="link" size="sm" disabled={index === 0} onPress={() => goTo(index - 1)} />
            <Button title="Berikutnya" variant="link" size="sm" disabled={last} onPress={() => goTo(index + 1)} />
          </View>
        ) : null}
        <Button title="Daftar Jadi Merchant" onPress={onRegister} testID="btn-welcome-register" />
        <Button title="Masuk" variant="outline" onPress={onLogin} testID="btn-welcome-login" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 },
  pause: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginRight: -10 },
  segments: { flexDirection: "row", gap: 8, paddingTop: 10, paddingBottom: 4 },
  track: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.borderSoft, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3, backgroundColor: colors.tealDark },
  title: { marginTop: 22, fontFamily: fonts.extrabold, fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
  body: { marginTop: 8, fontSize: 15, lineHeight: 22 },
  sceneArea: { flex: 1, justifyContent: "center", alignItems: "center", paddingVertical: 16 },
  sceneCard: { flexShrink: 1, maxHeight: 300, borderRadius: radius.xl + 2, backgroundColor: colors.teal, alignItems: "center", justifyContent: "center", paddingVertical: 20, overflow: "hidden" },
  stepRow: { flexDirection: "row", justifyContent: "space-between" },
  srOnly: { position: "absolute", width: 1, height: 1, opacity: 0 },
});
