import { Image } from "expo-image";

const horizontalRatio = 963.75 / 283.5;
const logos = {
  horizontal: {
    source: require("../../../../assets/images/logo-fill.svg"),
    aspectRatio: horizontalRatio,
    contentFit: "contain",
  },
  stacked: {
    source: require("../../../../assets/images/logo-app-fill.svg"),
    aspectRatio: 1.5,
    contentFit: "cover",
  },
  white: {
    source: require("../../../../assets/images/logo-white.svg"),
    aspectRatio: horizontalRatio,
    contentFit: "contain",
  },
} as const;

export function Logo({ width = 136, variant = "horizontal" }: { width?: number; variant?: keyof typeof logos }) {
  const { source, aspectRatio, contentFit } = logos[variant];
  return (
    <Image
      source={source}
      contentFit={contentFit}
      accessible
      accessibilityLabel="wondr merchant"
      style={{ width, aspectRatio, flexShrink: 1 }}
    />
  );
}
