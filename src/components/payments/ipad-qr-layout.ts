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
