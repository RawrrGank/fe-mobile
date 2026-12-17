import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { G, Path, Rect, Text } from "react-native-svg";

import { colors, fonts } from "@/theme";

export type SceneTone = "waiting" | "revision" | "rejected";

/** Field color behind the header, status text and shop. */
export const sceneField: Record<SceneTone, string> = {
  waiting: colors.teal,
  revision: colors.lime,
  rejected: colors.borderSoft,
};

const SKYLINE: Record<SceneTone, string> = {
  waiting: colors.sceneTeal,
  revision: colors.sceneLime,
  rejected: colors.sceneGray,
};

const MAX_WIDTH = 480;
const STRIPES = [0, 1, 2, 3, 4, 5, 6];

/** Shop standing on the bottom edge of the colored field. Decorative: the status text carries the meaning. */
export function StorefrontScene({ tone, sign }: { tone: SceneTone; sign: string }) {
  const { width: windowWidth } = useWindowDimensions();
  const width = Math.min(windowWidth, MAX_WIDTH);
  const awning = tone === "rejected" ? colors.subtle : colors.orange;

  return (
    <View style={styles.scene} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={(width * 194) / 390} viewBox="0 0 390 194">
        <Path d="M0 150h26v-34h30v78H0zM334 194v-90h24v22h32v68z" fill={SKYLINE[tone]} />

        <Rect x={54} y={60} width={282} height={134} fill={colors.white} />
        <Path d="M54 60h282v42H54z" fill={colors.border} />

        <Rect x={78} y={106} width={76} height={88} fill={colors.ink} />
        <Rect x={86} y={114} width={60} height={80} fill={colors.tealDeep} />
        <Path d="M86 114h60L86 170z" fill={colors.sceneGlass} />
        <Rect x={134} y={154} width={5} height={16} fill={colors.lime} />

        <Rect x={176} y={110} width={138} height={62} fill={colors.ink} />
        <Rect x={183} y={117} width={124} height={48} fill={colors.tealDeep} />
        <Path d="M183 117h70l-48 48h-22z" fill={colors.sceneGlass} />
        <Rect x={199} y={127} width={92} height={27} fill={colors.lime} />
        <Text x={245} y={145} textAnchor="middle" fontSize={13} fontFamily={fonts.bold} fill={colors.ink}>
          {sign}
        </Text>
        <Rect x={170} y={172} width={150} height={7} fill={awning} />

        <Rect x={96} y={10} width={198} height={34} fill={colors.ink} />
        <Rect x={128} y={25} width={134} height={5} fill={colors.lime} />
        <G>
          {STRIPES.map((i) => (
            <Path key={i} d={`M${41 + i * 44} 44h44v30a22 18 0 0 1-44 0z`} fill={i % 2 ? colors.white : awning} />
          ))}
        </G>
        <Path d="M41 44h308v6H41z" fill={colors.ink} opacity={0.18} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { alignItems: "center", borderBottomWidth: 6, borderBottomColor: colors.ink },
});
