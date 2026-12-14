import { Image } from "expo-image";

import { colors, radius } from "@/theme";

const merchantLogo = require("../../../../assets/images/merchant.svg");
const aspectRatio = 963.75 / 283.5;

export function Logo({ width = 136, transparent = false }: { width?: number; transparent?: boolean }) {
  return (
    <Image
      source={merchantLogo}
      contentFit="contain"
      accessible
      accessibilityLabel="wondr merchant"
      style={{
        width,
        aspectRatio,
        flexShrink: 1,
        backgroundColor: transparent ? "transparent" : colors.ink,
        borderRadius: transparent ? 0 : radius.sm,
      }}
    />
  );
}
