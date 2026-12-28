import { StatusBar } from "expo-status-bar";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";

import { AppText, Logo } from "@/components/ui";

import { Dot } from "./splash-art";

const WHITE = "#FFFFFF";
const ORANGE = "#FF8C26";

/** Layar tunggu saat membaca simpanan dan memulihkan sesi, senada dengan splash. */
export function SessionSplash() {
  const { width: W, height: H } = useWindowDimensions();
  const u = W / 390; // lebar acuan desain

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="loadingBg" x1="0" y1="0" x2="0.35" y2="1">
            <Stop offset="0" stopColor="#17B2A7" />
            <Stop offset="0.55" stopColor="#22C0B3" />
            <Stop offset="1" stopColor="#3CD0C3" />
          </LinearGradient>
        </Defs>
        <Rect width={W} height={H} fill="url(#loadingBg)" />
        <Circle cx={W} cy={H * 0.18} r={170 * u} fill={WHITE} opacity={0.09} />
        <Circle cx={0} cy={H * 0.8} r={130 * u} fill={WHITE} opacity={0.07} />
        <Path
          d={`M${30 * u} ${H * 0.8} L${130 * u} ${H * 0.71} L${188 * u} ${H * 0.75} L${350 * u} ${H * 0.61} M${304 * u} ${H * 0.61} H${350 * u} V${H * 0.61 + 46 * u}`}
          fill="none" stroke={WHITE} strokeOpacity={0.09} strokeWidth={20 * u} strokeLinecap="round" strokeLinejoin="round"
        />
        <Path d={`M0 0 H${86 * u} Q${86 * u} ${86 * u} 0 ${86 * u}Z`} fill="#CFA9F7" />
        <Path d={`M${W} ${H - 86 * u} V${H} H${W - 86 * u} Q${W - 86 * u} ${H - 86 * u} ${W} ${H - 86 * u}Z`} fill={ORANGE} />
      </Svg>

      <View style={styles.center}>
        <Logo width={230 * u} variant="white" />
        <View style={styles.dots} accessibilityRole="progressbar" accessibilityLabel="Memuat">
          <Dot size={10} color={ORANGE} delay={0} />
          <Dot size={10} color="#E8C483" delay={200} />
          <Dot size={10} color={WHITE} delay={400} />
        </View>
        <AppText variant="small" weight="semibold" color={WHITE} center accessibilityLiveRegion="polite">
          Menyiapkan tokomu…
        </AppText>
      </View>

      <View style={styles.footer}>
        <AppText variant="small" weight="bold" color={WHITE}>Didukung oleh</AppText>
        <View style={styles.bni}>
          <AppText variant="small" weight="extrabold" color="#087F80">BNI</AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#22C0B3" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 20, paddingHorizontal: 24 },
  dots: { flexDirection: "row", gap: 12, paddingVertical: 6 },
  footer: { position: "absolute", left: 0, right: 0, bottom: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  bni: { backgroundColor: WHITE, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 2 },
});
