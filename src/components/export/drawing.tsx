import type { Ref } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { G, Path, Text as SvgText } from "react-native-svg";

type Transform = { x: number; y: number; scale: number };
export type Shape = { d: string; fill?: string; stroke?: string; strokeWidth?: number; dash?: number[]; transform?: Transform };
export type TextLine = { text: string; x: number; y: number; size: number; font: string; color: string; anchor: "start" | "middle" | "end" };

/**
 * Gambar yang diekspor menjadi PNG. Satu tata letak dipakai SVG (native) dan canvas (web), sehingga tidak perlu
 * library tangkapan layar yang membutuhkan APK baru.
 */
export type Drawing = { width: number; height: number; shapes: Shape[]; lines: TextLine[] };

export const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;

/** Gambar di luar layar yang difoto menjadi PNG. */
export function DrawingCapture({ drawing, ref }: { drawing: Drawing; ref: Ref<Svg> }) {
  const { width, height, shapes, lines } = drawing;
  return (
    <View style={styles.hidden} pointerEvents="none" collapsable={false}
      accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg ref={ref} width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {shapes.map(({ d, fill, stroke, strokeWidth, dash, transform }, index) => (
          <G key={index} transform={transform && `translate(${transform.x} ${transform.y}) scale(${transform.scale})`}>
            <Path d={d} fill={fill ?? "none"} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} />
          </G>
        ))}
        {lines.map((item, index) => (
          <SvgText key={index} x={item.x} y={item.y} textAnchor={item.anchor} fontFamily={item.font}
            fontSize={item.size} fill={item.color}>
            {item.text}
          </SvgText>
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { position: "absolute", width: 0, height: 0, overflow: "hidden", opacity: 0 },
});
