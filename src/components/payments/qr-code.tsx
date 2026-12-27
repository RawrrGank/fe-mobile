import { create } from "qrcode";
import { useMemo } from "react";
import Svg, { Path, Rect } from "react-native-svg";

export function useQrGraphic(value: string | undefined) {
  return useMemo(() => {
    if (!value) return undefined;
    const { modules } = create(value, { errorCorrectionLevel: "M" });
    const size = modules.size + 8;
    const segments: string[] = [];
    for (let row = 0; row < modules.size; row++) {
      for (let col = 0; col < modules.size; col++) {
        if (modules.get(row, col)) segments.push(`M${col + 4},${row + 4}h1v1h-1z`);
      }
    }
    return { size, path: segments.join("") };
  }, [value]);
}

export type QrGraphic = NonNullable<ReturnType<typeof useQrGraphic>>;

export function QrCode({ graphic }: { graphic: QrGraphic }) {
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${graphic.size} ${graphic.size}`}
      accessibilityRole="image" accessibilityLabel="Kode QRIS">
      <Rect width={graphic.size} height={graphic.size} fill="white" />
      <Path d={graphic.path} fill="black" />
    </Svg>
  );
}
