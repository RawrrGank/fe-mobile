import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";

/** The two floating cards on the splash. Designed on a 250 x 180 canvas, everything scales by `f` (px per design unit). */

export const CARD_W = 250;
export const CARD_H = 180;

const INK = "#183632";
const SUB = "#455454";
const LIME = "#D9EF49";
const GREEN = "#0C8F5C";

function CardShell({ f, children }: { f: number; children: React.ReactNode }) {
  return (
    <View
      style={{
        width: CARD_W * f,
        height: CARD_H * f,
        borderRadius: 26 * f,
        backgroundColor: "#FFFFFF",
        shadowColor: "#004640",
        shadowOpacity: 0.28,
        shadowRadius: 14 * f,
        shadowOffset: { width: 0, height: 8 * f },
        elevation: 8,
      }}
    >
      {children}
    </View>
  );
}

function Pill({ f, width, label }: { f: number; width: number; label: string }) {
  return (
    <View
      style={{
        position: "absolute",
        left: 20 * f,
        top: 20 * f,
        width: width * f,
        height: 36 * f,
        borderRadius: 18 * f,
        backgroundColor: LIME,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <AppText weight="extrabold" color={INK} style={{ fontSize: 20 * f, lineHeight: 26 * f }}>
        {label}
      </AppText>
    </View>
  );
}

/** "QRIS berhasil" card: check pops in after the card lands. */
export function SuccessCard({ f }: { f: number }) {
  const [pop] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, delay: 1900, friction: 4, tension: 120, useNativeDriver: true }).start();
  }, [pop]);

  return (
    <CardShell f={f}>
      <Pill f={f} width={168} label="QRIS berhasil" />
      <AppText weight="semibold" color={SUB} style={{ position: "absolute", left: 22 * f, top: 70 * f, fontSize: 20 * f, lineHeight: 26 * f }}>
        Kopi susu x3
      </AppText>
      <Animated.View
        style={{
          position: "absolute",
          left: 21 * f,
          top: 121 * f,
          width: 34 * f,
          height: 34 * f,
          borderRadius: 17 * f,
          backgroundColor: GREEN,
          alignItems: "center",
          justifyContent: "center",
          transform: [{ scale: pop }],
        }}
      >
        <View style={{ width: 16 * f, height: 8 * f, borderLeftWidth: 4.5 * f, borderBottomWidth: 4.5 * f, borderColor: "#FFFFFF", transform: [{ rotate: "-45deg" }, { translateY: -2 * f }] }} />
      </Animated.View>
      <AppText weight="extrabold" color="#0C7A52" style={{ position: "absolute", left: 64 * f, top: 120 * f, fontSize: 26 * f, lineHeight: 32 * f, letterSpacing: -0.5 }}>
        Rp 45.000
      </AppText>
    </CardShell>
  );
}

const BARS = [
  { x: 22, h: 26, color: "#72D1C9" },
  { x: 56, h: 40, color: "#72D1C9" },
  { x: 90, h: 32, color: "#72D1C9" },
  { x: 124, h: 54, color: "#72D1C9" },
  { x: 158, h: 46, color: "#72D1C9" },
  { x: 192, h: 72, color: "#FF8C26" },
];

function Bar({ f, x, h, color, delay }: { f: number; x: number; h: number; color: string; delay: number }) {
  const [grow] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(grow, { toValue: 1, duration: 600, delay, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }).start();
  }, [grow, delay]);
  return (
    <Animated.View
      style={{
        position: "absolute",
        left: x * f,
        bottom: 20 * f,
        width: 24 * f,
        height: h * f,
        borderRadius: 5 * f,
        backgroundColor: color,
        transformOrigin: "50% 100%",
        transform: [{ scaleY: grow }],
      }}
    />
  );
}

/** "Hari ini" card: bars grow one after another. */
export function SummaryCard({ f }: { f: number }) {
  return (
    <CardShell f={f}>
      <Pill f={f} width={112} label="Hari ini" />
      <AppText weight="bold" color={SUB} style={{ position: "absolute", left: 22 * f, top: 66 * f, fontSize: 21 * f, lineHeight: 27 * f }}>
        38 transaksi
      </AppText>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {BARS.map((b, i) => (
          <Bar key={b.x} f={f} x={b.x} h={b.h} color={b.color} delay={1500 + i * 120} />
        ))}
      </View>
    </CardShell>
  );
}
