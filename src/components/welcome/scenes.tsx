import { Image } from "expo-image";


/** Flat character scenes for the welcome slides (canvas Part 9, Arah A). Drawn on a 300 × 232 grid. */
export const RATIO = 232 / 300;

/** Height over width of splash-screen-1.svg, which draws its own rounded background. */
export const QRIS_RATIO = 510 / 689;

export function QrisScene({ width }: { width: number }) {
  return (
    <Image
      source={require("../../../assets/images/splash-screen-1.svg")}
      style={{ width, height: width * QRIS_RATIO }}
      contentFit="contain"
      accessible
      accessibilityRole="image"
      accessibilityLabel="QRIS Scene"
    />
  );
}

export function StockScene({ width }: { width: number }) {
  return (
    <Image
      source={require("../../../assets/images/splash-screen-2.svg")}
      style={{ width, height: width * QRIS_RATIO }}
      contentFit="contain"
      accessible
      accessibilityRole="image"
      accessibilityLabel="Stock Scene"
    />
  );
}

export function OutletScene({ width }: { width: number }) {
  return (
    <Image
      source={require("../../../assets/images/splash-screen-3.svg")}
      style={{ width, height: width * QRIS_RATIO }}
      contentFit="contain"
      accessible
      accessibilityRole="image"
      accessibilityLabel="Outlet Scene"
    />
  );
}

export function AnalyticsScene({ width }: { width: number }) {
  return (
    <Image
      source={require("../../../assets/images/splash-screen-4.svg")}
      style={{ width, height: width * QRIS_RATIO }}
      contentFit="contain"
      accessible
      accessibilityRole="image"
      accessibilityLabel="Analytics Scene"
    />
  );
}
