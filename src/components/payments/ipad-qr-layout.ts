import { Platform, useWindowDimensions, type ViewStyle } from "react-native";

const isIPad = Platform.OS === "ios" && Platform.isPad;

export const iPadQrColumn: ViewStyle | undefined = isIPad
  ? { width: "100%", maxWidth: 520, alignSelf: "center" }
  : undefined;

export function useIPadQrFrame(maxSize: number, horizontalPadding: number, heightFraction = 0.5) {
  const { width, height } = useWindowDimensions();
  if (!isIPad) return undefined;

  // Set both dimensions so Yoga cannot derive the height from the unclamped percentage width.
  const size = Math.max(0, Math.floor(Math.min(maxSize, width - horizontalPadding, height * heightFraction)));
  return { width: size, height: size };
}

/** Lebar kolom layar pindai saat ringkasan dan tombol ada di samping kamera. */
export const scanWideColumn: ViewStyle = { width: "100%", maxWidth: 860, alignSelf: "center" };

/** Ukuran kamera untuk layar lebar mendatar (tablet); undefined berarti susun ke bawah seperti di HP. */
export function useScanSideBySide() {
  const { width, height } = useWindowDimensions();
  if (width < 900 || width <= height) return undefined;

  // 180: perkiraan tinggi status bar, judul, dan jarak layar, supaya kamera muat tanpa digulir.
  const frameHeight = Math.max(240, Math.min(560, Math.floor(height - 180)));
  return { width: Math.floor(frameHeight * 0.75), height: frameHeight };
}
