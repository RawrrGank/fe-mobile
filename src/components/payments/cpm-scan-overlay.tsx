import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";

import { AppText, Icon } from "@/components/ui";
import { colors, fonts, radius } from "@/theme";

import { useReduceMotion } from "./use-reduce-motion";

const FRAME_MAX = 248;
const LOCKED = 152;
const FRAME_RADIUS = 28;
const DIM = 900;
const TRAIL = 56;
/** Satu putaran garis scan (turun lalu naik), disampel dari kurva sinus. */
const STEPS = Array.from({ length: 21 }, (_, i) => i / 20);

/** Bingkai, garis scan, dan animasi "QR terkunci" di atas pratinjau kamera. */
export function CpmScanOverlay({ width, height, detected }: { width: number; height: number; detected: boolean }) {
  const reduce = useReduceMotion();
  const [sweep] = useState(() => new Animated.Value(0));
  const [breathe] = useState(() => new Animated.Value(0));
  const [lock] = useState(() => new Animated.Value(0));
  const [rings] = useState(() => new Animated.Value(0));

  const size = Math.max(LOCKED, Math.min(FRAME_MAX, width - 80, height - 80));
  const left = (width - size) / 2;
  const top = (height - size) / 2;
  const travel = size - 32;

  useEffect(() => {
    if (detected || reduce) return;
    sweep.setValue(0);
    breathe.setValue(0);
    const loops = [
      Animated.loop(Animated.timing(sweep, { toValue: 1, duration: 2200, easing: Easing.linear, useNativeDriver: true })),
      Animated.loop(Animated.sequence([
        Animated.timing(breathe, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(breathe, { toValue: 0, duration: 800, useNativeDriver: true }),
      ])),
    ];
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [detected, reduce, sweep, breathe]);

  useEffect(() => {
    lock.setValue(detected && reduce ? 1 : 0);
    rings.setValue(0);
    if (!detected) return;
    AccessibilityInfo.announceForAccessibility("QR pelanggan terbaca");
    if (reduce) return;
    const animation = Animated.parallel([
      Animated.spring(lock, { toValue: 1, damping: 12, stiffness: 180, useNativeDriver: true }),
      Animated.timing(rings, { toValue: 1, duration: 800, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [detected, reduce, lock, rings]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Gelapkan area di luar bingkai lewat border yang sangat tebal. */}
      <Animated.View style={[styles.dim, {
        left: left - DIM, top: top - DIM, width: size + DIM * 2, height: size + DIM * 2,
        transform: [{ scale: lock.interpolate({ inputRange: [0, 1], outputRange: [1, LOCKED / size] }) }],
      }]} />

      {detected ? (
        <View style={[styles.locked, { left: (width - LOCKED) / 2, top: (height - LOCKED) / 2 }]}>
          {[0, 0.25].map((start) => (
            <Animated.View key={start} style={[styles.ring, {
              opacity: rings.interpolate({ inputRange: [0, start, start + 0.01, 0.75 + start, 1], outputRange: [0, 0, 1, 0, 0], extrapolate: "clamp" }),
              transform: [{ scale: rings.interpolate({ inputRange: [start, 0.75 + start], outputRange: [0.6, 1.7], extrapolate: "clamp" }) }],
            }]} />
          ))}
          <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale: lock.interpolate({ inputRange: [0, 1], outputRange: [1.4, 1] }) }] }]}>
            <Corners size={LOCKED} stroke={7} />
          </Animated.View>
          <Animated.View style={[styles.check, { transform: [{ scale: lock }] }]}>
            <Icon name="check" size={34} color={colors.ink} />
          </Animated.View>
        </View>
      ) : (
        <>
          <Animated.View style={{ position: "absolute", left, top, transform: [{ scale: breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1.035] }) }] }}>
            <Corners size={size} stroke={6} />
          </Animated.View>
          {reduce ? null : (
            <Animated.View style={{
              position: "absolute", left: left + 12, width: size - 24, top: top + 16, height: 3,
              transform: [{ translateY: sweep.interpolate({ inputRange: STEPS, outputRange: STEPS.map((t) => (travel * (1 - Math.cos(t * 2 * Math.PI))) / 2) }) }],
            }}>
              {/* Jejak selalu berada di belakang arah gerak garis. */}
              <Animated.View style={[styles.trail, { bottom: 3, opacity: sweep.interpolate({ inputRange: [0, 0.48, 0.52, 1], outputRange: [1, 1, 0, 0] }) }]}>
                <Trail id="scan-down" width={size - 24} from={0} to={0.45} />
              </Animated.View>
              <Animated.View style={[styles.trail, { top: 3, opacity: sweep.interpolate({ inputRange: [0, 0.48, 0.52, 1], outputRange: [0, 0, 1, 1] }) }]}>
                <Trail id="scan-up" width={size - 24} from={0.45} to={0} />
              </Animated.View>
              <View style={styles.line} />
            </Animated.View>
          )}
          <View style={styles.status}>
            <View style={styles.pill} accessibilityLiveRegion="polite">
              <View style={styles.dot} />
              <AppText style={styles.pillText} color={colors.white}>Mencari QR…</AppText>
            </View>
          </View>
        </>
      )}
    </View>
  );
}

function Corners({ size, stroke }: { size: number; stroke: number }) {
  const a = stroke / 2;
  const b = size - a;
  const r = FRAME_RADIUS - a;
  const arm = size * 0.21;
  const d = `M${a} ${arm}V${a + r}Q${a} ${a} ${a + r} ${a}H${arm}`
    + `M${size - arm} ${a}H${b - r}Q${b} ${a} ${b} ${a + r}V${arm}`
    + `M${b} ${size - arm}V${b - r}Q${b} ${b} ${b - r} ${b}H${size - arm}`
    + `M${arm} ${b}H${a + r}Q${a} ${b} ${a} ${b - r}V${size - arm}`;
  return (
    <Svg width={size} height={size}>
      <Path d={d} stroke={colors.teal} strokeWidth={stroke} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

function Trail({ id, width, from, to }: { id: string; width: number; from: number; to: number }) {
  return (
    <Svg width={width} height={TRAIL}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.teal} stopOpacity={from} />
          <Stop offset="1" stopColor={colors.teal} stopOpacity={to} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={TRAIL} fill={`url(#${id})`} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  dim: { position: "absolute", borderWidth: DIM, borderColor: colors.scrim, borderRadius: DIM + FRAME_RADIUS },
  locked: { position: "absolute", width: LOCKED, height: LOCKED, alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: FRAME_RADIUS, borderWidth: 3, borderColor: colors.teal },
  check: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", backgroundColor: colors.teal },
  trail: { position: "absolute", left: 0, right: 0, height: TRAIL },
  line: { height: 3, borderRadius: 3, backgroundColor: colors.teal },
  status: { position: "absolute", left: 0, right: 0, bottom: 14, alignItems: "center" },
  pill: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.scrimStrong },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.teal },
  pillText: { fontFamily: fonts.bold, fontSize: 14 },
});
