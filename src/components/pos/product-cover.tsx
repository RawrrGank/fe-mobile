import { Image } from "expo-image";
import { StyleSheet } from "react-native";

import type { ProductImage } from "@/services/pos";

export function ProductCover({ images, dimmed }: { images?: readonly ProductImage[]; dimmed?: boolean }) {
  const cover = images?.find((image) => image.position === 1) ?? images?.[0];
  if (!cover) return null;

  return (
    <Image source={cover.url} recyclingKey={cover.id} contentFit="cover" accessible={false}
      style={[StyleSheet.absoluteFill, dimmed && styles.dimmed]} />
  );
}

const styles = StyleSheet.create({ dimmed: { opacity: 0.45 } });
