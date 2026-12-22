import { StyleSheet, Text, type TextProps, type TextStyle } from "react-native";

import { colors, fonts } from "@/theme";

type Variant = "h1" | "h2" | "title" | "body" | "bodyStrong" | "small" | "caption" | "amount";

const VARIANTS = {
  h1: { fontFamily: fonts.extrabold, fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
  h2: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
  title: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  amount: { fontFamily: fonts.extrabold, fontSize: 26, lineHeight: 32, letterSpacing: -0.3 },
} satisfies Record<Variant, TextStyle>;

export type AppTextProps = TextProps & {
  variant?: Variant;
  color?: string;
  center?: boolean;
  weight?: keyof typeof fonts;
};

/** Every text in the app goes through here so the font is always Plus Jakarta Sans. */
export function AppText({ variant = "body", color = colors.text, center, weight, style, ...rest }: AppTextProps) {
  const typography = VARIANTS[variant];
  const customStyle = StyleSheet.flatten(style);
  const fontSize = customStyle?.fontSize ?? typography.fontSize;

  // Keep the variant's line-height ratio when larger text has no explicit line height.
  const lineHeight = customStyle?.lineHeight ?? Math.ceil(
    typography.lineHeight * Math.max(1, fontSize / typography.fontSize),
  );

  return (
    <Text
      {...rest}
      style={[
        typography,
        { color },
        center && { textAlign: "center" },
        weight && { fontFamily: fonts[weight] },
        customStyle,
        { lineHeight },
      ]}
    />
  );
}
