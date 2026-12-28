import { useEffect, useState } from "react";
import { Animated, Easing, Image, StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop, Circle } from "react-native-svg";

import { AppText, Logo } from "@/components/ui";
import { colors } from "@/theme";

import { CARD_H, CARD_W, SuccessCard, SummaryCard } from "./stat-cards";

/**
 * Splash layout. Everything is positioned on a 900 x 1800 design canvas and scaled by `u`
 * (px per design unit), so it matches the approved mock on any phone. Only the kiosk is a bitmap.
 */

const KIOSK = require("../../../assets/images/toko-maju-kiosk.png");
const KIOSK_PX = { w: 986, h: 848 };
const KIOSK_DESIGN = { x: 30, y: 470, w: 840 };
const WHITE = "#FFFFFF";
const ORANGE = "#FF8C26";

function loopValue(v: Animated.Value, ms: number, delay = 0) {
  return Animated.sequence([
    Animated.delay(delay),
    Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    ),
  ]);
}

/** Fades and rises into place after `delay`. */
function FadeUp({ delay, rise, style, children }: { delay: number; rise: number; style?: object; children: React.ReactNode }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 700, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v, delay]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [rise, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

function Spark({ size, left, top, delay }: { size: number; left: number; top: number; delay: number }) {
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const a = loopValue(t, 800, delay);
    a.start();
    return () => a.stop();
  }, [t, delay]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        left,
        top,
        opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }),
        transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.15] }) }, { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "20deg"] }) }],
      }}
    >
      <Svg width={size} height={size} viewBox="0 0 40 40">
        <Path d="M20 0 Q24 16 40 20 Q24 24 20 40 Q16 24 0 20 Q16 16 20 0Z" fill="#FFD34D" />
      </Svg>
    </Animated.View>
  );
}

export function Dot({ size, color, delay }: { size: number; color: string; delay: number }) {
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const a = loopValue(t, 600, delay);
    a.start();
    return () => a.stop();
  }, [t, delay]);
  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }),
        transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }],
      }}
    />
  );
}

/** A card that drops in, then floats. Rotation is fixed per card. */
function FloatingCard({ left, top, rotate, enterDelay, rise, floatBy, children }: { left: number; top: number; rotate: string; enterDelay: number; rise: number; floatBy: number; children: React.ReactNode }) {
  const [enter] = useState(() => new Animated.Value(0));
  const [float] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(enter, { toValue: 1, delay: enterDelay, friction: 6, tension: 70, useNativeDriver: true }).start();
    const loop = loopValue(float, 2200, enterDelay + 1000);
    loop.start();
    return () => loop.stop();
  }, [enter, float, enterDelay]);
  const y = Animated.add(enter.interpolate({ inputRange: [0, 1], outputRange: [-rise, 0] }), float.interpolate({ inputRange: [0, 1], outputRange: [0, -floatBy] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: "absolute", left, top, opacity: enter.interpolate({ inputRange: [0, 0.5], outputRange: [0, 1], extrapolate: "clamp" }), transform: [{ translateY: y }, { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }, { rotate }] }}
    >
      {children}
    </Animated.View>
  );
}

function Bokeh({ x, y, r, opacity, delay, u, ox, oy }: { x: number; y: number; r: number; opacity: number; delay: number; u: number; ox: number; oy: number }) {
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const a = loopValue(t, 3000, delay);
    a.start();
    return () => a.stop();
  }, [t, delay]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: "absolute", left: ox + (x - r) * u, top: oy + (y - r) * u, width: 2 * r * u, height: 2 * r * u, borderRadius: r * u, backgroundColor: WHITE, opacity, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -18 * u] }) }] }}
    />
  );
}

export function SplashArt() {
  const { width: W, height: H } = useWindowDimensions();
  const u = Math.min(W / 900, H / 1800);
  const ox = (W - 900 * u) / 2;
  const oy = Math.max(0, (H - 1800 * u) / 2);
  const X = (v: number) => ox + v * u;
  const Y = (v: number) => oy + v * u;

  const [rise] = useState(() => new Animated.Value(0));
  const [breathe] = useState(() => new Animated.Value(0));
  const [scan] = useState(() => new Animated.Value(0));
  const [ping] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.spring(rise, { toValue: 1, delay: 250, friction: 6, tension: 60, useNativeDriver: true }).start();
    const loops = [loopValue(breathe, 2000, 1300), loopValue(scan, 900, 1200)];
    const pingLoop = Animated.sequence([
      Animated.delay(1400),
      Animated.loop(Animated.timing(ping, { toValue: 1, duration: 2400, easing: Easing.out(Easing.quad), useNativeDriver: true })),
    ]);
    loops.forEach((l) => l.start());
    pingLoop.start();
    return () => {
      loops.forEach((l) => l.stop());
      pingLoop.stop();
    };
  }, [rise, breathe, scan, ping]);

  // kiosk bitmap geometry
  const kw = KIOSK_DESIGN.w * u;
  const kh = (kw * KIOSK_PX.h) / KIOSK_PX.w;
  const k = kw / KIOSK_PX.w; // px per bitmap pixel
  const kLeft = X(KIOSK_DESIGN.x);
  const kTop = Y(KIOSK_DESIGN.y);

  // cards: design-space centres (left, right)
  const cardF = 0.85 * u;
  const cw = CARD_W * cardF;
  const ch = CARD_H * cardF;

  const logoW = 560 * u;

  return (
    <View style={StyleSheet.absoluteFill}>
      {/* backdrop: gradient, soft circles, growth arrow, corners */}
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="bg" x1="0" y1="0" x2="0.35" y2="1">
            <Stop offset="0" stopColor="#17B2A7" />
            <Stop offset="0.55" stopColor="#22C0B3" />
            <Stop offset="1" stopColor="#3CD0C3" />
          </LinearGradient>
        </Defs>
        <Rect width={W} height={H} fill="url(#bg)" />
        <Circle cx={X(900)} cy={Y(640)} r={420 * u} fill={WHITE} opacity={0.09} />
        <Circle cx={X(-40)} cy={Y(1300)} r={300 * u} fill={WHITE} opacity={0.07} />
        <G transform={`translate(${ox} ${oy}) scale(${u})`} fill="none" stroke={WHITE} strokeOpacity={0.09} strokeWidth={46} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M70 1290 L300 1070 L430 1170 L800 760" />
          <Path d="M690 760 H800 V870" />
        </G>
        <Path d={`M0 0 H${200 * u} Q${200 * u} ${200 * u} 0 ${200 * u}Z`} fill="#CFA9F7" />
        <Path d={`M${W} ${H - 200 * u} V${H} H${W - 200 * u} Q${W - 200 * u} ${H - 200 * u} ${W} ${H - 200 * u}Z`} fill={ORANGE} />
      </Svg>
      <Bokeh x={110} y={420} r={16} opacity={0.18} delay={0} u={u} ox={ox} oy={oy} />
      <Bokeh x={800} y={330} r={11} opacity={0.2} delay={700} u={u} ox={ox} oy={oy} />
      <Bokeh x={760} y={1240} r={14} opacity={0.15} delay={1400} u={u} ox={ox} oy={oy} />
      <Bokeh x={90} y={1130} r={10} opacity={0.18} delay={2100} u={u} ox={ox} oy={oy} />

      {/* logo */}
      <FadeUp delay={50} rise={24 * u} style={{ position: "absolute", left: X(170), top: Y(170) }}>
        <Logo width={logoW} variant="white" />
      </FadeUp>

      {/* kiosk + live overlays (scan line, payment ping, sparks) */}
      <Animated.View
        style={{
          position: "absolute",
          left: kLeft,
          top: kTop,
          width: kw,
          height: kh,
          opacity: rise.interpolate({ inputRange: [0, 0.6], outputRange: [0, 1], extrapolate: "clamp" }),
          transformOrigin: "50% 100%",
          transform: [
            { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [110 * u, 0] }) },
            { scale: Animated.multiply(rise.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }), breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1.012] })) },
          ],
        }}
      >
        <Image source={KIOSK} style={{ width: kw, height: kh }} resizeMode="contain" accessibilityLabel="Kasir dan pemilik toko merayakan pembayaran QRIS" />
        {/* Replace the wordmark printed on the illustrated phone. */}
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            position: "absolute",
            left: 816 * k,
            top: 318 * k,
            width: 80 * k,
            height: 32 * k,
            borderRadius: 6 * k,
            backgroundColor: colors.ink,
            alignItems: "center",
            justifyContent: "center",
            transform: [{ rotate: "7deg" }],
          }}
        >
          <Logo width={73 * k} variant="white" />
        </View>
        <View style={{ position: "absolute", left: 493 * k, top: 587 * k, width: 92 * k, height: 90 * k, overflow: "hidden" }} pointerEvents="none">
          <Animated.View style={{ height: 6 * k, backgroundColor: "#3DD5D0", opacity: 0.9, transform: [{ translateY: scan.interpolate({ inputRange: [0, 1], outputRange: [3 * k, 80 * k] }) }] }} />
        </View>
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: (846 - 18) * k,
            top: (437 - 18) * k,
            width: 36 * k,
            height: 36 * k,
            borderRadius: 18 * k,
            borderWidth: 4 * k,
            borderColor: "#0C8F5C",
            opacity: ping.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.9, 0, 0] }),
            transform: [{ scale: ping.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 2.4, 2.4] }) }],
          }}
        />
        <Spark size={40 * k} left={(912 - 20) * k} top={(250 - 20) * k} delay={0} />
        <Spark size={20 * k} left={(952 - 10) * k} top={(278 - 10) * k} delay={600} />
        <Spark size={18 * k} left={(872 - 9) * k} top={(246 - 9) * k} delay={1100} />
      </Animated.View>

      {/* floating cards */}
      <FloatingCard left={X(135) - cw / 2} top={Y(570) - ch / 2} rotate="-8deg" enterDelay={900} rise={110 * u} floatBy={10 * u}>
        <SuccessCard f={cardF} />
      </FloatingCard>
      <FloatingCard left={X(765) - cw / 2} top={Y(564) - ch / 2} rotate="7deg" enterDelay={1150} rise={110 * u} floatBy={12 * u}>
        <SummaryCard f={cardF} />
      </FloatingCard>

      {/* copy */}
      <FadeUp delay={1100} rise={26 * u} style={{ position: "absolute", left: 0, right: 0, top: Y(1280), alignItems: "center" }}>
        <AppText weight="extrabold" color={WHITE} center style={{ fontSize: 62 * u, lineHeight: 75 * u, letterSpacing: -0.4 }}>
          {"Terima QRIS,\nusaha makin lancar"}
        </AppText>
      </FadeUp>
      <FadeUp delay={1300} rise={26 * u} style={{ position: "absolute", left: 0, right: 0, top: Y(1447), alignItems: "center" }}>
        <AppText weight="medium" color={WHITE} center style={{ fontSize: 36 * u, lineHeight: 49 * u }}>
          {"Catat penjualan dan pantau pembayaran\ndalam satu aplikasi."}
        </AppText>
      </FadeUp>

      {/* loading dots */}
      <FadeUp delay={1300} rise={26 * u} style={{ position: "absolute", left: 0, right: 0, top: Y(1591), alignItems: "center" }}>
        <View style={{ flexDirection: "row", gap: 11 * u }} accessibilityRole="progressbar" accessibilityLabel="Memuat">
          <Dot size={22 * u} color={ORANGE} delay={0} />
          <Dot size={22 * u} color="#E8C483" delay={200} />
          <Dot size={22 * u} color="#72D1C9" delay={400} />
        </View>
      </FadeUp>

      {/* footer */}
      <FadeUp delay={1300} rise={26 * u} style={{ position: "absolute", left: 0, right: 0, top: Y(1694), alignItems: "center" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 * u }}>
          <AppText weight="bold" color={WHITE} style={{ fontSize: 29 * u }}>
            Didukung oleh
          </AppText>
          <View style={{ width: 88 * u, height: 42 * u, borderRadius: 12 * u, backgroundColor: WHITE, alignItems: "center", justifyContent: "center" }}>
            <AppText weight="extrabold" color="#087F80" style={{ fontSize: 29 * u }}>
              BNI
            </AppText>
          </View>
        </View>
      </FadeUp>
    </View>
  );
}
